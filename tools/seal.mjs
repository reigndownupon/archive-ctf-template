import { createCipheriv, createHash, randomBytes } from 'node:crypto';

// The phrase comes from the evidence. All cryptography runs locally.
function seal(words, value) {
  const key = createHash('sha256').update(words.join(' ')).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final(), cipher.getAuthTag()]);
  return [iv.toString('base64'), data.toString('base64')];
}
export function releaseForm(words, decoyWords, genuine, forged) {
  const records = [seal(words,genuine), seal(decoyWords,forged)];
  return `<section aria-labelledby="release-heading"><h2 id="release-heading">Release desk</h2>
<p>Enter the four words from the recording in order to open its release slip. Separate them with spaces.</p>
<form id="release-form" data-records='${JSON.stringify(records)}'>
<label for="phrase">Four recording words</label>
<input id="phrase" name="phrase" type="text" maxlength="96" autocomplete="off" autocapitalize="none" spellcheck="false" required>
<button type="submit">Open slip</button></form>
<p id="release-result" role="status" aria-live="polite"></p>
<noscript>Ask the organizer to verify your four words if JavaScript is unavailable.</noscript></section>`;
}
