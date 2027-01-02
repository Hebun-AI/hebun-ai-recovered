/* The two refusals of connection-authority.server.ts, in the words every provider page uses. */
export const CONNECTION_AUTHORITY_SENTENCES = Object.freeze({
  "not-authorized":
    "Only someone with authority over this organization's connections can do this: a Governance authority, or the owner if the organization has not set up Governance yet. Nothing was changed.",
  "authority-unavailable": "Hebun could not check your authority over connections just now, so nothing was changed. Try again shortly.",
});

/** Shown in place of the controls. */
export const CONNECTION_CONTROLS_WITHHELD = Object.freeze({
  "not-authorized":
    "You can see this connection but not change it. Ask a Governance authority, or the owner if the organization has not set up Governance yet.",
  "authority-unavailable": "Hebun could not check whether you may change this connection. Try again shortly.",
});
