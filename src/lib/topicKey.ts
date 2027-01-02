/** Progress key of a topic, built from stable ids (must match the backend). */
export function topicKey(moduleId: string, chapterId: string, topicId: string): string {
  return `${moduleId}::${chapterId}::${topicId}`;
}
