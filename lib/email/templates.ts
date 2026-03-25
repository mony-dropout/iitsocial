const DEFAULT_APP_BASE_URL = "https://iitsocial.com";

export type EmailTemplate = {
  subject: string;
  textBody: string;
  htmlBody: string;
};

function getAppBaseUrl() {
  return (process.env.APP_BASE_URL?.trim() || DEFAULT_APP_BASE_URL).replace(/\/+$/, "");
}

function getStudentProfileUrl(entryNumber: string) {
  return `${getAppBaseUrl()}/student/${encodeURIComponent(entryNumber)}`;
}

export function buildProfileInteractionEmail(entryNumber: string): EmailTemplate {
  const profileUrl = getStudentProfileUrl(entryNumber);

  return {
    subject: "someone interacted with your iitsocial profile",
    textBody: [
      "yoo someone just commented some gossip about you.",
      `check out what they said at ${profileUrl}`,
      "",
      "btw iitsocial is THE place where all the campus gossip happens, check it out gng.",
      "love ~ mony",
    ].join("\n"),
    htmlBody: [
      "<p>yoo someone just commented some gossip about you.</p>",
      `<p>check out what they said at <a href="${profileUrl}">${profileUrl}</a></p>`,
      "<p>btw iitsocial is THE place where all the campus gossip happens, check it out gng.<br/>love ~ mony</p>",
    ].join(""),
  };
}

export function buildTaggedOnOtherProfileEmail(profileEntryNumber: string): EmailTemplate {
  const profileUrl = getStudentProfileUrl(profileEntryNumber);

  return {
    subject: "someone tagged you on iitsocial",
    textBody: [
      "yoo someone just said revealed this rumor about you. is this true?",
      profileUrl,
      "",
      "btw iitsocial is THE place where all the campus gossip happens, check it out gng.",
      "love ~ mony",
    ].join("\n"),
    htmlBody: [
      "<p>yoo someone just said revealed this rumor about you. is this true?</p>",
      `<p><a href="${profileUrl}">${profileUrl}</a></p>`,
      "<p>btw iitsocial is THE place where all the campus gossip happens, check it out gng.<br/>love ~ mony</p>",
    ].join(""),
  };
}
