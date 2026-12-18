// Title/background music (Suno, issue #16): one looping track, started after the first
// interaction, with its own on/off switch and volume slider. Sound effects are separate
// (the "Klang" button in index.html). Loudness = Pottery.MUSIC_GAIN * slider.
(function () {
  'use strict';
  var SRC = './music/toepferwerkstatt-titel.mp3';
  var KEY_ON = 'toepfern.musik', KEY_VOL = 'toepfern.musik-lautstaerke';
  var FADE = 1.0; // seconds
  var GESTURES = ['pointerdown', 'keydown', 'touchend'];

  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }

  var on = load(KEY_ON) !== 'aus';
  var volume = Pottery.musicVolume(load(KEY_VOL));
  var started = false, ctx = null, gain = null, audio = null;

  function apply() {
    if (!gain) return;
    var t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(Pottery.musicGain(on, volume), t, FADE / 3);
  }

  function ensureAudio() {
    if (audio) return true;
    try {
      audio = new Audio(); audio.preload = 'none'; audio.loop = true; audio.src = SRC;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      gain = ctx.createGain(); gain.gain.value = 0;
      ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
      audio.addEventListener('error', function () { console.warn('Musik konnte nicht geladen werden:', SRC); });
      window.__musik = { audio: audio, ctx: ctx, gain: gain };
      return true;
    } catch (e) { console.warn('Musik nicht verfügbar:', e); audio = null; return false; }
  }

  function play() {
    if (!on || !ensureAudio()) return;
    if (ctx.state === 'suspended') ctx.resume();
    apply();
    var p = audio.play();
    if (p && p.catch) p.catch(function (e) { console.warn('Musik konnte nicht starten:', e); });
  }

  function firstGesture() {
    if (started) return;
    started = true;
    GESTURES.forEach(function (n) { document.removeEventListener(n, firstGesture, true); });
    play();
  }
  GESTURES.forEach(function (n) { document.addEventListener(n, firstGesture, true); });

  document.addEventListener('visibilitychange', function () {
    if (!audio) return;
    if (document.hidden) audio.pause(); else if (on) play();
  });

  function setOn(value) {
    on = value; save(KEY_ON, on ? 'an' : 'aus');
    firstGesture();
    if (on) play(); else { apply(); setTimeout(function () { if (!on && audio) audio.pause(); }, FADE * 1000); }
    render();
  }

  var btn, slider, label;
  function render() {
    btn.textContent = on ? '🎵 Musik an' : '🔇 Musik aus';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    slider.disabled = !on;
    label.style.opacity = on ? '1' : '.45';
  }

  function build() {
    var box = document.createElement('div');
    box.id = 'musik-bedienung';
    box.style.cssText = 'position:fixed;left:10px;bottom:8px;z-index:2147483646;display:flex;gap:12px;align-items:center;padding:8px 12px;border-radius:12px;background:rgba(251,246,236,.92);border:2px solid #B9A58A;font:700 18px/1.2 "Nunito Sans",system-ui,sans-serif;color:#35261B';
    btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = 'min-height:48px;padding:0 14px;font:inherit;color:#35261B;background:#F4ECDF;border:2px solid #B9A58A;border-radius:12px;cursor:pointer';
    btn.addEventListener('click', function () { setOn(!on); btn.blur(); });
    label = document.createElement('label');
    label.style.cssText = 'display:flex;gap:8px;align-items:center';
    label.appendChild(document.createTextNode('Lautstärke'));
    slider = document.createElement('input');
    slider.type = 'range'; slider.min = '0'; slider.max = '100'; slider.step = '5';
    slider.value = String(Math.round(volume * 100));
    slider.setAttribute('aria-label', 'Lautstärke der Musik');
    slider.style.cssText = 'width:140px;height:32px;accent-color:#B45E3A';
    slider.addEventListener('input', function () {
      volume = Pottery.musicVolume(slider.value / 100); save(KEY_VOL, String(volume)); apply();
    });
    label.appendChild(slider);
    box.appendChild(btn); box.appendChild(label);
    document.body.appendChild(box);
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
