import { character } from './character.js';
import { keyboard } from './keyboard.js';
import { estate, faces, timetable, tower } from './models.js';
import { start3D } from './stage.js';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

/* 3D */
let harshal = null;
async function threeD() {
  await Promise.allSettled([document.fonts.load('900 80px "M PLUS Rounded 1c"'), document.fonts.load('800 80px "M PLUS Rounded 1c"')]);
  if (!start3D()) return; // The plain headline and text stay in place.
  document.documentElement.classList.add('has-3d');
  keyboard($('#keyboard'), {
    onPress: () => { click(); harshal?.hop(); },
    onEnter: () => $('#work').scrollIntoView(),
  });
  const models = { timetable, faces, estate, tower };
  for (const figure of $$('[data-model]')) {
    const status = $('[role="status"]', figure);
    const button = $('button', figure);
    const act = models[figure.dataset.model]($('canvas', figure), (text) => { status.textContent = text; });
    let busy = false;
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      button.setAttribute('aria-disabled', 'true');
      await act();
      harshal?.react(`done-${figure.dataset.model}`, true);
      button.removeAttribute('aria-disabled');
      busy = false;
    });
  }
  harshal = character({ lines: JSON.parse($('#character-lines').textContent), toggle: $('#character-toggle') });
}
threeD();

/* Key sound: off until someone turns it on */
let audio = null;
let soundOn = false;
const soundButton = $('#sound');
soundButton.addEventListener('click', () => {
  soundOn = !soundOn;
  audio ??= new AudioContext();
  audio.resume();
  soundButton.setAttribute('aria-pressed', soundOn);
  soundButton.textContent = soundOn ? 'Turn key sound off' : 'Turn key sound on';
  click();
});
function click() {
  if (!soundOn) return;
  const t = audio.currentTime;
  const length = 0.05;
  const buffer = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.14));
  const noise = new AudioBufferSourceNode(audio, { buffer });
  const filter = new BiquadFilterNode(audio, { type: 'bandpass', frequency: 1700 + Math.random() * 900, Q: 0.9 });
  const gain = new GainNode(audio, { gain: 0.5 });
  noise.connect(filter).connect(gain).connect(audio.destination);
  noise.start(t);
}

/* Skill keys */
const answer = $('#skill-answer');
$$('.key').forEach((key) => key.addEventListener('click', () => {
  click();
  $$('.key[aria-pressed="true"]').forEach((k) => k.setAttribute('aria-pressed', 'false'));
  key.setAttribute('aria-pressed', 'true');
  const used = key.dataset.used.split('|').filter(Boolean);
  const list = used.length > 1 ? `${used.slice(0, -1).join(', ')} and ${used.at(-1)}` : used[0];
  answer.replaceChildren(
    Object.assign(document.createElement('strong'), { textContent: key.textContent.trim() }),
    used.length ? ` was used in ${list}.` : ' is in my toolkit, but not tied to one item on this page.',
  );
}));

/* API console */
const output = $('#api-output');
const meta = $('#api-meta');
$$('[data-endpoint]').forEach((button) => button.addEventListener('click', async () => {
  $$('[data-endpoint]').forEach((b) => b.setAttribute('aria-pressed', b === button));
  const url = button.dataset.endpoint;
  meta.textContent = `Calling ${url}`;
  const began = performance.now();
  try {
    const reply = await fetch(url, { headers: { Accept: 'application/json' } });
    const body = await reply.json();
    meta.textContent = `${reply.status} ${reply.ok ? 'OK' : 'error'} in ${Math.round(performance.now() - began)} ms`;
    output.textContent = JSON.stringify(body, null, 2);
    output.scrollTop = 0;
  } catch {
    meta.textContent = 'No reply. Check your connection and call it again.';
  }
}));

/* Contact form */
const form = $('#contact-form');
const note = $('#form-note');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if ('mailto' in form.dataset) {
    // This site has nowhere to store messages, so hand over to the visitor's own email app.
    const { name, message } = form.elements;
    const subject = encodeURIComponent(`Portfolio message from ${name.value || 'a visitor'}`);
    const body = encodeURIComponent(message.value);
    location.href = `mailto:${form.dataset.email}?subject=${subject}&body=${body}`;
    note.textContent = `Your email app should open now. If it doesn't, write to ${form.dataset.email}.`;
    return;
  }
  const button = $('button[type="submit"]', form);
  button.disabled = true;
  note.textContent = 'Sending your message.';
  $$('.is-invalid', form).forEach((f) => { f.classList.remove('is-invalid'); f.removeAttribute('aria-invalid'); });
  $$('.invalid-feedback', form).forEach((f) => { f.textContent = ''; });
  try {
    const reply = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    const body = await reply.json();
    if (reply.ok) {
      form.reset();
      note.textContent = body.message;
      harshal?.react('sent', true);
    } else {
      note.textContent = body.errors.__all__?.[0] || 'Fix the marked fields, then send it again.';
      for (const [name, errors] of Object.entries(body.errors)) {
        const field = form.elements[name];
        if (!field) continue;
        field.classList.add('is-invalid');
        field.setAttribute('aria-invalid', 'true');
        $(`#${name}-error`).textContent = errors[0];
      }
      $('.is-invalid', form)?.focus();
    }
  } catch {
    note.textContent = `The message didn't send. Check your connection, or email ${form.dataset.email}.`;
  }
  button.disabled = false;
});

/* Close the phone menu after choosing a section */
$$('#menu a').forEach((a) => a.addEventListener('click', () => {
  if ($('#menu').classList.contains('show')) bootstrap.Collapse.getOrCreateInstance('#menu').hide();
}));
