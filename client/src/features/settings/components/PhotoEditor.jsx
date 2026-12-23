import { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { useSavePhoto } from '../hooks.js';
import { cropPhoto, placePhoto, readPhoto, toFile, toPreview } from '../lib/photo.js';

const BOX = 220;
const START = { zoom: 1, x: 0, y: 0 };

/** Pick a photo, drag it into the circle, save. `onPreview` shows it on the island meanwhile. */
export function PhotoEditor({ user, onPreview, onDone }) {
  const input = useRef(null);
  const drag = useRef(null);
  const [img, setImg] = useState(null);
  const [view, setView] = useState(START);
  const [problem, setProblem] = useState('');
  const save = useSavePhoto();

  useEffect(() => () => img && URL.revokeObjectURL(img.src), [img]);
  useEffect(() => {
    if (!img) return undefined;
    const timer = setTimeout(() => onPreview(toPreview(cropPhoto(img, view))), 120);
    return () => clearTimeout(timer);
  }, [img, view, onPreview]);

  const pick = async (e) => {
    const [file] = e.target.files;
    e.target.value = '';
    if (!file) return;
    setProblem('');
    try {
      setImg(await readPhoto(file));
      setView(START);
    } catch (err) {
      setProblem(err.message);
    }
  };
  const store = async () => {
    setProblem('');
    try {
      save.mutate(await toFile(cropPhoto(img, view)), { onSuccess: onDone });
    } catch (err) {
      setProblem(err.message);
    }
  };

  const place = img && placePhoto(img, BOX, view);
  const move = (dx, dy) =>
    setView((v) => {
      const now = placePhoto(img, BOX, v);
      return { ...v, x: (now.dx + dx) / BOX, y: (now.dy + dy) / BOX };
    });
  const KEYS = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };

  return (
    <div className="gr-side">
      <input ref={input} type="file" accept="image/*" hidden onChange={pick} aria-label="Photo" />
      {img ? (
        <>
          <div
            className="pf-crop"
            role="group"
            tabIndex={0}
            aria-label="Move your photo. Drag it, or use the arrow keys."
            onKeyDown={(e) => {
              if (!KEYS[e.key]) return;
              e.preventDefault();
              move(...KEYS[e.key]);
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = [e.clientX, e.clientY];
            }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              move(e.clientX - drag.current[0], e.clientY - drag.current[1]);
              drag.current = [e.clientX, e.clientY];
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            <img
              src={img.src}
              alt=""
              draggable={false}
              style={{ width: place.width, height: place.height, left: place.left, top: place.top }}
            />
          </div>
          <label className="pf-zoom">
            <span>Zoom</span>
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={view.zoom}
              onChange={(e) => setView((v) => ({ ...v, zoom: Number(e.target.value) }))}
            />
          </label>
        </>
      ) : (
        <button type="button" className="pf-drop" onClick={() => input.current.click()}>
          <span>
            <Icon name="camera" size={30} />
          </span>
          <b>Choose a photo</b>
        </button>
      )}
      {(problem || save.error) && (
        <p className="gr-error" role="alert">
          {problem || authErrorMessage(save.error)}
        </p>
      )}
      {img && (
        <>
          <Button loading={save.isPending} onClick={store}>
            Save photo
          </Button>
          <Button variant="ghost" onClick={() => input.current.click()}>
            Choose another
          </Button>
        </>
      )}
      {!img && user.avatarUrl && (
        <Button
          variant="ghost"
          loading={save.isPending}
          onClick={() => save.mutate(null, { onSuccess: onDone })}
        >
          Remove photo
        </Button>
      )}
    </div>
  );
}
