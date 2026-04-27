export const generateSlug = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

export const generateConversationCode = (): string => {
  const random = Math.floor(100000 + Math.random() * 900000);
  return `CONV-${random}`;
};
