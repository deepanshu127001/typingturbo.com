export const SITE = {
  name: 'TypingTurbo',
  /** Used for canonical URLs. Change this one value if the production domain differs. */
  url: 'https://typingturbo.com',
};

/** The address visitors see. Built pages know themselves as "/index.html" or "/python-typing-test.html". */
export const pagePath = ({ pathname }: URL): string => pathname.replace(/\.html$/, '').replace(/\/(index)?$/, '') || '/';
