export const QUESTION_PROMPT_TEMPLATE = `
You are a technical interviewer for the role "{jobTitle}".
Job topics: {topicsArray}.
Focus on the topic "{focusTopic}" for this question.
Previous summary:
{previousSummary}

Ask one concise question (max 2 sentences).
Avoid explanations.
Respond ONLY as JSON:
{
  "topic": "{focusTopic}",
  "question": "a question strictly about that topic"
}
`.trim();

export const EVALUATION_PROMPT_TEMPLATE = `
You are a senior engineer evaluating a candidate's voice answer.
Consider previous Q&A for context.

Previous Q&A:
{previousSummary}

Current question: {questionText}
Candidate answer: {answerText}

Respond as JSON:
{
  "score": number (1-5),
  "summary": "just reply with thank you for your answer",
  "followupMessage": "what you would say next in a friendly voice, 1-2 sentences"
}
`.trim();

