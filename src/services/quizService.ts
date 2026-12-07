import {
  getFirestore,
  doc,
  collection,
  setDoc,
  getDoc,
  deleteDoc,
  updateDoc,
  onSnapshot,
  runTransaction,
  query,
  where,
} from '@react-native-firebase/firestore';
import {
  Quiz,
  QuizQuestion,
  QuizSession,
  QuizSubmission,
  QuizSubmissionItem,
} from '../types/quiz';

const db = getFirestore();

// Calculate match/score for a specific question given both answers
export const calculateQuestionMatch = (
  question: QuizQuestion,
  ansA: any,
  ansB: any
): boolean => {
  if (ansA === undefined || ansB === undefined || ansA === null || ansB === null) {
    return false;
  }

  if (question.type === 'slider') {
    const numA = Number(ansA);
    const numB = Number(ansB);
    return Math.abs(numA - numB) <= 1; // Within 1 point on slider is a match!
  }

  if (question.type === 'open_text') {
    const strA = String(ansA).trim().toLowerCase().replace(/\s+/g, ' ');
    const strB = String(ansB).trim().toLowerCase().replace(/\s+/g, ' ');
    return strA === strB;
  }

  if (question.mode === 'guess') {
    if (question.correctAnswer) {
      return String(ansA).trim().toLowerCase() === String(question.correctAnswer).trim().toLowerCase();
    }
    return String(ansA).trim().toLowerCase() === String(ansB).trim().toLowerCase();
  }

  return String(ansA).trim().toLowerCase() === String(ansB).trim().toLowerCase();
};

/**
 * Creates or retrieves an active quiz session between two linked partners.
 * Uses atomic Firestore transactions to prevent session split race conditions.
 */
export const createOrGetQuizSession = async (
  quiz: Quiz,
  myUid: string,
  partnerUid: string,
  myName: string,
  partnerName: string,
  myAvatar?: string,
  partnerAvatar?: string
): Promise<string> => {
  const sortedUids = [myUid, partnerUid].sort();
  const sessionId = `session_${quiz.id}_${sortedUids.join('_')}`;
  const sessionRef = doc(db, 'quizSessions', sessionId);

  try {
    return await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(sessionRef);

      if (snapshot.exists()) {
        const data = snapshot.data() as QuizSession;
        // A session left half-played for a long time is stale: resuming it would skip the
        // lobby (old ready flags) and drop both partners into the middle of an old quiz.
        const STALE_MS = 2 * 60 * 60 * 1000;
        const isStale =
          data.status !== 'waiting' && Date.now() - (data.startedAt || 0) > STALE_MS;
        if (data.status !== 'finished' && data.quizId === quiz.id && !isStale) {
          // Both partners join the exact same active document
          return sessionId;
        }

        // Archive finished session to quiz history before overwriting
        try {
          const archiveRef = doc(db, 'quizHistory', `${sessionId}_${data.finishedAt || Date.now()}`);
          transaction.set(archiveRef, data);
        } catch (archErr) {
          console.log('Archiving past quiz session error:', archErr);
        }
      }

      const newSession: QuizSession = {
        sessionId,
        quizId: quiz.id,
        quizTitle: quiz.title,
        quizEmoji: quiz.emoji,
        players: sortedUids as [string, string],
        playerNames: {
          [myUid]: myName || 'Player 1',
          [partnerUid]: partnerName || 'Player 2',
        },
        playerAvatars: {
          [myUid]: myAvatar || '',
          [partnerUid]: partnerAvatar || '',
        },
        currentIndex: 0,
        status: 'waiting',
        questions: quiz.questions,
        answers: {
          [myUid]: {},
          [partnerUid]: {},
        },
        readyPlayers: {
          [myUid]: false,
          [partnerUid]: false,
        },
        revealed: false,
        scores: {
          [myUid]: 0,
          [partnerUid]: 0,
        },
        startedAt: Date.now(),
      };

      const sanitizedSession = sanitizeForFirestore(newSession);
      transaction.set(sessionRef, sanitizedSession);
      return sessionId;
    });
  } catch (error) {
    console.error('Error in createOrGetQuizSession:', error);
    throw error;
  }
};

/**
 * Subscribes to real-time session doc updates.
 */
export const subscribeToQuizSession = (
  sessionId: string,
  onUpdate: (session: QuizSession | null) => void
) => {
  if (!sessionId) {
    onUpdate(null);
    return () => {};
  }
  try {
    const sessionRef = doc(db, 'quizSessions', sessionId);
    return onSnapshot(
      sessionRef,
      (snapshot) => {
        try {
          if (snapshot.exists()) {
            onUpdate(snapshot.data() as QuizSession);
          } else {
            onUpdate(null);
          }
        } catch (e) {
          console.log('Quiz session snapshot parse error:', e);
          onUpdate(null);
        }
      },
      (error) => {
        console.log('Quiz session snapshot error:', error?.message || error);
        onUpdate(null);
      }
    );
  } catch (e) {
    console.log('Error setting up quiz session listener:', e);
    onUpdate(null);
    return () => {};
  }
};

/**
 * Toggles Ready status in Lobby. When both are ready, starts countdown.
 */
export const togglePlayerReady = async (
  sessionId: string,
  uid: string,
  isReady: boolean
) => {
  const sessionRef = doc(db, 'quizSessions', sessionId);
  try {
    await runTransaction(db, async (transaction) => {
      const docSnap = await transaction.get(sessionRef);
      if (!docSnap.exists()) return;

      const session = docSnap.data() as QuizSession;
      const readyPlayers = { ...session.readyPlayers, [uid]: isReady };
      const players = session.players;

      const bothReady = players.every((p) => readyPlayers[p] === true);

      transaction.update(sessionRef, {
        readyPlayers,
        status: bothReady ? 'active' : session.status,
      });
    });
  } catch (e) {
    console.error('Error in togglePlayerReady transaction:', e);
    try {
      await updateDoc(sessionRef, {
        [`readyPlayers.${uid}`]: isReady,
      });
    } catch (fallbackErr) {
      console.error('Fallback togglePlayerReady error:', fallbackErr);
    }
  }
};

/**
 * Submits an answer safely using a Firestore Transaction (Race Condition Guard).
 */
export const submitAnswerTransaction = async (
  sessionId: string,
  uid: string,
  qIndex: number,
  answerValue: any
) => {
  const sessionRef = doc(db, 'quizSessions', sessionId);

  try {
    await runTransaction(db, async (transaction) => {
      const docSnap = await transaction.get(sessionRef);
      if (!docSnap.exists()) return;

      const session = docSnap.data() as QuizSession;
      const answers = { ...session.answers };

      if (!answers[uid]) {
        answers[uid] = {};
      }
      answers[uid][qIndex] = answerValue;

      const players = session.players;
      const otherUid = players.find((p) => p !== uid) || players[0];

      const myAnswer = answers[uid]?.[qIndex];
      const otherAnswer = answers[otherUid]?.[qIndex];

      const bothAnswered = myAnswer !== undefined && otherAnswer !== undefined;

      let updatedScores = { ...session.scores };
      let revealed = session.revealed;

      if (bothAnswered && !revealed) {
        revealed = true;
        const question = session.questions[qIndex];

        if (question.mode === 'guess') {
          // Evaluate Player A's guess against partner's answer (or question.correctAnswer)
          const targetForA = question.correctAnswer ?? otherAnswer;
          if (calculateQuestionMatch(question, myAnswer, targetForA)) {
            updatedScores[uid] = (updatedScores[uid] || 0) + 1;
          }

          // Evaluate Player B's guess against partner's answer (or question.correctAnswer)
          const targetForB = question.correctAnswer ?? myAnswer;
          if (calculateQuestionMatch(question, otherAnswer, targetForB)) {
            updatedScores[otherUid] = (updatedScores[otherUid] || 0) + 1;
          }
        } else {
          // Match Mode: if both answered matching values, both score +1
          const isMatch = calculateQuestionMatch(question, myAnswer, otherAnswer);
          if (isMatch) {
            updatedScores[uid] = (updatedScores[uid] || 0) + 1;
            if (otherUid !== uid) {
              updatedScores[otherUid] = (updatedScores[otherUid] || 0) + 1;
            }
          }
        }
      }

      transaction.update(sessionRef, {
        answers,
        revealed,
        scores: updatedScores,
        status: revealed ? 'revealed' : 'active',
      });
    });
  } catch (e) {
    console.error('Error in submitAnswerTransaction:', e);
  }
};

/**
 * Submits an optional reaction note on a revealed question.
 */
export const submitAnswerNote = async (
  sessionId: string,
  qIndex: number,
  uid: string,
  noteText: string
) => {
  const sessionRef = doc(db, 'quizSessions', sessionId);
  try {
    await runTransaction(db, async (transaction) => {
      const docSnap = await transaction.get(sessionRef);
      if (!docSnap.exists()) return;

      const session = docSnap.data() as QuizSession;
      const notes = { ...(session.notes || {}) };

      if (!notes[qIndex]) {
        notes[qIndex] = {};
      }
      notes[qIndex][uid] = noteText.trim();

      transaction.update(sessionRef, { notes });
    });
  } catch (e) {
    console.error('Error in submitAnswerNote:', e);
  }
};

/**
 * Advances to the next question or finishes the quiz session.
 */
export const advanceNextQuestion = async (
  sessionId: string,
  currentIdx: number,
  totalQuestions: number
) => {
  const sessionRef = doc(db, 'quizSessions', sessionId);

  try {
    if (currentIdx + 1 >= totalQuestions) {
      await updateDoc(sessionRef, {
        status: 'finished',
        revealed: true,
        finishedAt: Date.now(),
      });
    } else {
      await updateDoc(sessionRef, {
        currentIndex: currentIdx + 1,
        revealed: false,
        status: 'active',
      });
    }
  } catch (e) {
    console.error('Error in advanceNextQuestion:', e);
  }
};

/**
 * Recursively removes undefined fields from objects/arrays so Firestore never throws
 * "Unsupported field value: undefined" errors.
 */
export const sanitizeForFirestore = (obj: any): any => {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore).filter((item) => item !== undefined);
  }
  if (typeof obj === 'object') {
    const clean: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (val !== undefined) {
        clean[key] = sanitizeForFirestore(val);
      }
    }
    return clean;
  }
  return obj;
};

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Publishes a custom quiz to Firestore with a 7-day expiration time and returns the quizId + shareable URL.
 * Reuses existing document ID if re-uploading an existing published quiz.
 */
export const publishCustomQuiz = async (
  quiz: Quiz,
  existingQuizId?: string
): Promise<{ id: string; url: string; expiresAt: number }> => {
  const finalId = existingQuizId && !existingQuizId.startsWith('draft_')
    ? existingQuizId
    : doc(collection(db, 'quizzes')).id;

  const quizRef = doc(db, 'quizzes', finalId);
  const expiresAt = Date.now() + SEVEN_DAYS_MS;
  const url = `https://mylove.app/quiz?id=${finalId}`;

  const finalQuiz: Quiz = {
    ...quiz,
    id: finalId,
    isCustom: true,
    isDraft: false,
    createdAt: quiz.createdAt || Date.now(),
    expiresAt,
    firebaseUrl: url,
    mode: quiz.mode || 'coop',
    timerPerQuestion: quiz.timerPerQuestion !== undefined ? quiz.timerPerQuestion : 30,
  };

  const sanitized = sanitizeForFirestore(finalQuiz);

  try {
    await setDoc(quizRef, sanitized);
    return { id: finalId, url, expiresAt };
  } catch (e: any) {
    const isPermError =
      e?.code === 'firestore/permission-denied' ||
      e?.message?.includes('permission-denied');
    if (isPermError) {
      console.warn('Firestore quizzes permission denied, attempting fallback to sharedPayloads...');
      try {
        const payloadRef = doc(db, 'sharedPayloads', finalId);
        await setDoc(payloadRef, {
          payloadCode: finalId,
          contentType: 'quiz',
          senderId: quiz.createdBy || 'anonymous',
          senderName: quiz.createdByName || 'Partner',
          text: JSON.stringify(sanitized),
          expiresAt,
          createdAt: Date.now(),
        });
        return { id: finalId, url, expiresAt };
      } catch (fallbackErr) {
        console.error('Fallback to sharedPayloads also failed:', fallbackErr);
      }
    }
    console.error('Error publishing custom quiz:', e);
    throw e;
  }
};

/**
 * Fetches a single quiz by ID from Firestore, with 7-day expiration verification.
 * Automatically deletes the quiz if expired and returns null with an expired flag.
 */
export const getQuizById = async (
  quizId: string
): Promise<{ quiz: Quiz | null; expired: boolean }> => {
  if (!quizId) return { quiz: null, expired: false };
  const cleanId = quizId.trim();

  try {
    const quizRef = doc(db, 'quizzes', cleanId);
    const snap = await getDoc(quizRef);
    if (snap.exists()) {
      const data = snap.data() as Quiz;
      const now = Date.now();

      // Check if the quiz is older than 7 days or past expiresAt
      const isExpired = Boolean(
        (data.expiresAt && now > data.expiresAt) ||
        (data.createdAt && now - data.createdAt > SEVEN_DAYS_MS)
      );

      if (isExpired) {
        // Clean up expired quiz from Firestore
        try {
          await deleteDoc(quizRef);
        } catch (delErr) {
          console.log('Error cleaning expired quiz:', delErr);
        }
        return { quiz: null, expired: true };
      }

      return { quiz: data, expired: false };
    }
  } catch (e) {
    console.log('Quizzes collection fetch error, trying sharedPayloads fallback:', e);
  }

  // Fallback check in sharedPayloads
  try {
    const payloadRef = doc(db, 'sharedPayloads', cleanId);
    const pSnap = await getDoc(payloadRef);
    if (pSnap.exists()) {
      const pData = pSnap.data();
      if (pData?.text) {
        const parsed = JSON.parse(pData.text) as Quiz;
        const now = Date.now();
        const isExpired = Boolean(
          (parsed.expiresAt && now > parsed.expiresAt) ||
          (pData.expiresAt && now > pData.expiresAt) ||
          (parsed.createdAt && now - parsed.createdAt > SEVEN_DAYS_MS)
        );

        if (isExpired) {
          deleteDoc(payloadRef).catch(() => {});
          return { quiz: null, expired: true };
        }

        return { quiz: parsed, expired: false };
      }
    }
  } catch (fallbackErr) {
    console.log('sharedPayloads fallback error:', fallbackErr);
  }

  return { quiz: null, expired: false };
};

/**
 * Extracts a quiz ID from raw user input, supporting both full URLs and raw IDs.
 * Examples:
 * - "https://mylove.app/quiz?id=qz_123" -> "qz_123"
 * - "mylove://quiz?id=qz_123" -> "qz_123"
 * - "qz_123" -> "qz_123"
 */
export const extractQuizIdFromInput = (input: string): string => {
  if (!input) return '';
  const trimmed = input.trim();

  // If user pasted a URL with query param ?id=xyz
  const urlMatch = trimmed.match(/[?&]id=([A-Za-z0-9_-]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }

  // If user pasted a URL path like /quiz/xyz
  const slashMatch = trimmed.match(/\/quiz\/([A-Za-z0-9_-]+)/);
  if (slashMatch && slashMatch[1]) {
    return slashMatch[1];
  }

  // If it's a URL but has no quiz ID, reject it (e.g. "https://mylove.app/quiz")
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('mylove://')) {
    return '';
  }

  // Only accept clean alphanumeric / underscore IDs
  if (/^[A-Za-z0-9_-]{3,64}$/.test(trimmed)) {
    return trimmed;
  }

  return '';
};

/**
 * Subscribes to custom quizzes created by self or partner from Firestore using optimized query.
 * Automatically filters out expired quizzes.
 */
export const subscribeToCustomQuizzes = (
  myUid: string,
  partnerUid: string,
  onUpdate: (quizzes: Quiz[]) => void
) => {
  if (!myUid && !partnerUid) {
    onUpdate([]);
    return () => {};
  }

  try {
    const quizzesRef = collection(db, 'quizzes');
    const targetUids = Array.from(new Set(['system', myUid, partnerUid].filter(Boolean)));
    const q = query(quizzesRef, where('createdBy', 'in', targetUids));

    return onSnapshot(
      q,
      (snapshot) => {
        try {
          const list: Quiz[] = [];
          const now = Date.now();
          snapshot.forEach((docSnap) => {
            const data = docSnap.data() as Quiz;
            // Exclude expired quizzes
            const isExpired = Boolean(
              (data.expiresAt && now > data.expiresAt) ||
              (data.createdAt && now - data.createdAt > SEVEN_DAYS_MS)
            );
            if (!isExpired) {
              list.push(data);
            }
          });
          onUpdate(list);
        } catch (e) {
          console.log('Error parsing custom quizzes:', e);
          onUpdate([]);
        }
      },
      (e) => {
        console.log('Custom quizzes snapshot error (handled):', e?.message || e);
        onUpdate([]);
      }
    );
  } catch (e) {
    console.log('Error setting up custom quizzes listener:', e);
    onUpdate([]);
    return () => {};
  }
};

/**
 * Extracts a submission ID from a shared link like https://mylove.app/quiz?submission=sub_123
 */
export const extractSubmissionIdFromInput = (input: string): string => {
  if (!input) return '';
  const trimmed = input.trim();
  const subMatch = trimmed.match(/[?&]submission=([A-Za-z0-9_-]+)/);
  if (subMatch && subMatch[1]) {
    return subMatch[1];
  }
  if (trimmed.startsWith('sub_') && /^[A-Za-z0-9_-]{4,64}$/.test(trimmed)) {
    return trimmed;
  }
  return '';
};

/**
 * Submits a partner's completed quiz answers for creator review, stamps, and signature.
 */
export const submitQuizForReview = async (
  quiz: Quiz,
  takerUid: string,
  takerName: string,
  items: QuizSubmissionItem[]
): Promise<{ submissionId: string; shareUrl: string }> => {
  const submissionId = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const subRef = doc(db, 'quizSubmissions', submissionId);

  const submission: QuizSubmission = {
    id: submissionId,
    quizId: quiz.id,
    quizTitle: quiz.title,
    quizEmoji: quiz.emoji || '💌',
    creatorUid: quiz.createdBy,
    creatorName: quiz.createdByName || 'Partner',
    takerUid,
    takerName: takerName || 'Partner',
    status: 'submitted',
    items,
    submittedAt: Date.now(),
  };

  const sanitized = sanitizeForFirestore(submission);
  const shareUrl = `https://mylove.app/quiz?submission=${submissionId}`;

  try {
    await setDoc(subRef, sanitized);
    return { submissionId, shareUrl };
  } catch (e: any) {
    const isPermError =
      e?.code === 'firestore/permission-denied' ||
      e?.message?.includes('permission-denied');
    if (isPermError) {
      const payloadRef = doc(db, 'sharedPayloads', submissionId);
      await setDoc(payloadRef, {
        payloadCode: submissionId,
        contentType: 'quiz_submission',
        senderId: takerUid,
        senderName: takerName || 'Partner',
        text: JSON.stringify(sanitized),
        createdAt: Date.now(),
      });
      return { submissionId, shareUrl };
    }
    throw e;
  }
};

/**
 * Fetches a single quiz submission by ID.
 */
export const getQuizSubmissionById = async (
  submissionId: string
): Promise<QuizSubmission | null> => {
  if (!submissionId) return null;
  const cleanId = submissionId.trim();

  try {
    const subRef = doc(db, 'quizSubmissions', cleanId);
    const snap = await getDoc(subRef);
    if (snap.exists()) {
      return snap.data() as QuizSubmission;
    }
  } catch (e) {
    console.log('quizSubmissions fetch error, trying sharedPayloads fallback:', e);
  }

  try {
    const payloadRef = doc(db, 'sharedPayloads', cleanId);
    const pSnap = await getDoc(payloadRef);
    if (pSnap.exists()) {
      const pData = pSnap.data();
      if (pData?.text) {
        return JSON.parse(pData.text) as QuizSubmission;
      }
    }
  } catch (fallbackErr) {
    console.log('sharedPayloads submission fallback error:', fallbackErr);
  }

  return null;
};

/**
 * Subscribes to a single quiz submission document in real time.
 */
export const subscribeToQuizSubmission = (
  submissionId: string,
  onUpdate: (submission: QuizSubmission | null) => void
) => {
  if (!submissionId) {
    onUpdate(null);
    return () => {};
  }

  let fallbackLoaded = false;
  const subRef = doc(db, 'quizSubmissions', submissionId);
  return onSnapshot(
    subRef,
    async (snap) => {
      try {
        if (snap?.exists?.()) {
          onUpdate(snap.data() as QuizSubmission);
        } else if (!fallbackLoaded) {
          fallbackLoaded = true;
          const fallback = await getQuizSubmissionById(submissionId);
          onUpdate(fallback);
        }
      } catch (e) {
        console.log('Quiz submission snapshot error:', e);
      }
    },
    async () => {
      const fallback = await getQuizSubmissionById(submissionId);
      onUpdate(fallback);
    }
  );
};

/**
 * Saves creator's stamps, notes, final love note, and handwritten signature,
 * marking the submission as 'signed' so it returns to the partner.
 */
export const signAndReturnQuizSubmission = async (
  submissionId: string,
  reviewedItems: QuizSubmissionItem[],
  finalNote: string,
  signaturePaths: string[],
  signatureColor: string = '#be185d'
): Promise<void> => {
  const subRef = doc(db, 'quizSubmissions', submissionId);
  const signedAt = Date.now();
  const payload = sanitizeForFirestore({
    status: 'signed',
    items: reviewedItems,
    finalNote: finalNote.trim(),
    signaturePaths,
    signatureColor,
    signedAt,
  });

  try {
    await updateDoc(subRef, payload);
  } catch (e: any) {
    const isPermError =
      e?.code === 'firestore/permission-denied' ||
      e?.code === 'firestore/not-found' ||
      e?.message?.includes('permission-denied') ||
      e?.message?.includes('NOT_FOUND');
    if (isPermError) {
      const existing = await getQuizSubmissionById(submissionId);
      if (!existing) throw e;
      const merged: QuizSubmission = {
        ...existing,
        ...payload,
        status: 'signed',
        signedAt,
      };
      const fallbackRef = doc(db, 'sharedPayloads', submissionId);
      await setDoc(fallbackRef, {
        payloadCode: submissionId,
        contentType: 'quiz_submission',
        senderId: merged.creatorUid,
        senderName: merged.creatorName,
        text: JSON.stringify(sanitizeForFirestore(merged)),
        createdAt: merged.submittedAt,
      });
      return;
    }
    throw e;
  }
};

/**
 * Marks a signed submission as unsealed once the partner opens the envelope.
 */
export const markQuizSubmissionUnsealed = async (submissionId: string): Promise<void> => {
  if (!submissionId) return;
  const unsealedAt = Date.now();
  try {
    await updateDoc(doc(db, 'quizSubmissions', submissionId), { unsealedAt });
  } catch {
    try {
      const existing = await getQuizSubmissionById(submissionId);
      if (existing) {
        const updated = { ...existing, unsealedAt };
        await setDoc(doc(db, 'sharedPayloads', submissionId), {
          payloadCode: submissionId,
          contentType: 'quiz_submission',
          senderId: updated.creatorUid,
          senderName: updated.creatorName,
          text: JSON.stringify(sanitizeForFirestore(updated)),
          createdAt: updated.submittedAt,
        });
      }
    } catch {
      // Non-critical
    }
  }
};

/**
 * Subscribes to all quiz submissions involving the current user (as creator or taker).
 */
export const subscribeToQuizSubmissions = (
  myUid: string,
  onUpdate: (submissions: QuizSubmission[]) => void
) => {
  if (!myUid) {
    onUpdate([]);
    return () => {};
  }

  const mapById = new Map<string, QuizSubmission>();
  const emit = () => {
    const sorted = Array.from(mapById.values()).sort(
      (a, b) => (b.signedAt || b.submittedAt || 0) - (a.signedAt || a.submittedAt || 0)
    );
    onUpdate(sorted);
  };

  try {
    const subsRef = collection(db, 'quizSubmissions');
    const qCreator = query(subsRef, where('creatorUid', '==', myUid));
    const qTaker = query(subsRef, where('takerUid', '==', myUid));

    const unsub1 = onSnapshot(
      qCreator,
      (snap) => {
        snap.forEach((d) => {
          const data = d.data() as QuizSubmission;
          if (data?.id) mapById.set(data.id, data);
        });
        emit();
      },
      (err) => console.log('Creator submissions listener error:', err?.message || err)
    );

    const unsub2 = onSnapshot(
      qTaker,
      (snap) => {
        snap.forEach((d) => {
          const data = d.data() as QuizSubmission;
          if (data?.id) mapById.set(data.id, data);
        });
        emit();
      },
      (err) => console.log('Taker submissions listener error:', err?.message || err)
    );

    return () => {
      unsub1();
      unsub2();
    };
  } catch (e) {
    console.log('Error setting up quizSubmissions listener:', e);
    onUpdate([]);
    return () => {};
  }
};

/**
 * Computes stamp & heart score summary for a reviewed/signed submission.
 */
export const getSubmissionScoreSummary = (items: QuizSubmissionItem[]) => {
  const total = items.length;
  let spotOnCount = 0;
  let cuteCount = 0;
  let plotTwistCount = 0;

  items.forEach((item) => {
    if (item.stamp === 'spot_on') spotOnCount += 1;
    else if (item.stamp === 'cute') cuteCount += 1;
    else if (item.stamp === 'plot_twist') plotTwistCount += 1;
  });

  const points = spotOnCount + cuteCount * 0.5;
  const percent = total > 0 ? Math.round((points / total) * 100) : 0;

  return {
    total,
    spotOnCount,
    cuteCount,
    plotTwistCount,
    points,
    percent,
  };
};


