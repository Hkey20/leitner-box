export function isWrittenAnswerCorrect(
  userAnswer: string,
  expectedAnswer: string
): boolean {
  return userAnswer.trim() === expectedAnswer.trim();
}
