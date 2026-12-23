'use client';
import { useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import Image from 'next/image';
import { createTree } from '../actions';
import { ORNAMENTS, SCENES, TOPPER_ART, TOPPERS, TREE_STYLES } from '../catalog';
import Icon from '../components/Icon';
import Scene from '../components/Scene';
import Topper from '../components/Topper';
import TreeArt, { preload3D } from '../components/TreeArt';
import WizardHeader from '../components/WizardHeader';
import Arrow from '../components/Arrow';

const STEPS = [null, 'Bạn tên là gì?', 'Chọn cây của bạn', 'Chọn đỉnh cây', 'Chọn phông nền'];
const CHARM_TITLE = 'Chọn charm cho người tuyết';

function Carousel({ label, index, total, onMove, children }) {
  return (
    <div className="preview-box">
      {children}
      <button type="button" className="icon-btn pager prev" aria-label="Trước" onClick={() => onMove(-1)}><Arrow dir="left" /></button>
      <button type="button" className="icon-btn pager next" aria-label="Sau" onClick={() => onMove(1)}><Arrow /></button>
      <p className="carousel-label">{label} · {index + 1} / {total}</p>
    </div>
  );
}

function SaveButton({ editing }) {
  const { pending } = useFormStatus();
  const label = editing ? 'Lưu thay đổi' : 'Lưu cây của tôi';
  return <button className="btn btn-red btn-block" disabled={pending}>{pending ? 'Đang lưu…' : <>{label} <Arrow /></>}</button>;
}

const indexOr = (i, fallback) => (i >= 0 ? i : fallback);

// Creates a tree, or edits one when `tree` (its saved fields) and `action` (updateTree bound to its id) are given.
export default function CreateWizard({ initialStyle, initialName = '', tree, action }) {
  const editing = !!tree;
  const saved = tree?.style === 'snowman' ? tree.topper.split(',') : [];
  const [step, setStep] = useState(1);
  const [name, setName] = useState(tree?.name ?? initialName);
  const [styleI, setStyleI] = useState(indexOr(TREE_STYLES.findIndex((s) => s.id === (tree?.style ?? initialStyle)), 0));
  const [topper, setTopper] = useState(TOPPERS.includes(tree?.topper) ? tree.topper : TOPPERS[0]);
  // ornament index per arm: viewer's left, right
  const [charmI, setCharmI] = useState([0, 2].map((d, i) => indexOr(ORNAMENTS.findIndex((o) => o.emoji === saved[i]), d)));
  const [arm, setArm] = useState(0);
  const [sceneI, setSceneI] = useState(indexOr(SCENES.findIndex((s) => s.id === tree?.scene), 0));
  const cycle = (set, len) => (d) => set((i) => (i + d + len) % len);
  const style = TREE_STYLES[styleI];
  // The snowman has no topper; step 3 picks a charm for its arm instead (stored in the same column).
  const snowman = style.id === 'snowman';
  const charm = ORNAMENTS[charmI[arm]];
  const setCharm = (f) => setCharmI((c) => c.map((v, i) => (i === arm ? f(v) : v)));
  const charms = charmI.map((i) => ORNAMENTS[i].emoji).join(',');
  const scene = SCENES[sceneI];
  // Step 1 only asks for a name: use that time to fetch the 3D view of step 2.
  const firstStyle = useRef(style.id);
  useEffect(() => preload3D(firstStyle.current), []);
  const thumbRow = useRef(null);
  // Keep the picked thumbnail in view when the carousel arrows move past the visible ones.
  useEffect(() => { thumbRow.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [styleI, sceneI, step]);

  return (
    <form className="wizard" action={action ?? createTree}>
      <WizardHeader title={editing ? 'Sửa cây' : 'Cây mới'} step={step} total={4} onBack={step > 1 ? () => setStep(step - 1) : null} closeHref={editing ? `/t/${tree.id}` : '/'} />
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="style" value={style.id} />
      <input type="hidden" name="topper" value={snowman ? charms : topper} />
      <input type="hidden" name="scene" value={scene.id} />

      <div className="wiz-body wide">
        <h2 className="step-title">{step === 3 && snowman ? CHARM_TITLE : STEPS[step]}</h2>
        {step === 1 && (
          <>
            <p className="muted center-text">Tên sẽ hiện trên cây của bạn.</p>
            <div className="name-field">
              <input
                aria-label="Tên của bạn"
                placeholder="Tên của bạn"
                maxLength={30}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (name.trim()) setStep(2); } }}
                autoFocus
              />
              <span className="counter">{name.length} / 30</span>
            </div>
          </>
        )}
        {step > 1 && (
          <Carousel
            label={step === 2 ? style.name : step === 3 ? (snowman ? charm.name : TOPPER_ART[topper][1]) : scene.name}
            index={step === 2 ? styleI : step === 3 ? (snowman ? charmI[arm] : TOPPERS.indexOf(topper)) : sceneI}
            total={step === 2 ? TREE_STYLES.length : step === 3 ? (snowman ? ORNAMENTS.length : TOPPERS.length) : SCENES.length}
            onMove={step === 2 ? cycle(setStyleI, TREE_STYLES.length) : step === 3 ? (snowman ? (d) => setCharm((v) => (v + d + ORNAMENTS.length) % ORNAMENTS.length) : (d) => setTopper(TOPPERS[(TOPPERS.indexOf(topper) + d + TOPPERS.length) % TOPPERS.length])) : cycle(setSceneI, SCENES.length)}
          >
            <Scene scene={step === 4 ? scene.id : 'pines'}>
              <TreeArt style={style.id} topper={snowman ? charms : topper} three className="preview-tree" />
            </Scene>
          </Carousel>
        )}
        {step === 3 && snowman && (
          <>
          <div className="arm-tabs" role="tablist" aria-label="Chọn tay">
            {['Tay trái', 'Tay phải'].map((label, i) => (
              <button key={label} type="button" role="tab" aria-selected={arm === i} className={arm === i ? 'on' : ''} onClick={() => setArm(i)}>
                <Icon e={ORNAMENTS[charmI[i]].emoji} /> {label}
              </button>
            ))}
          </div>
          <fieldset className="orn-grid">
            <legend>Charm cho {arm ? 'tay phải' : 'tay trái'}</legend>
            {ORNAMENTS.map((o, i) => (
              <label key={o.emoji} title={o.name}>
                <input type="radio" name="charm-pick" checked={i === charmI[arm]} onChange={() => setCharm(() => i)} aria-label={o.name} />
                <span><Icon e={o.emoji} /></span>
              </label>
            ))}
          </fieldset>
          </>
        )}
        {step === 3 && !snowman && (
          <div className="topper-row" role="radiogroup" aria-label="Đỉnh cây">
            {TOPPERS.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={t === topper} className={t === topper ? 'on' : ''} onClick={() => setTopper(t)} aria-label={TOPPER_ART[t][1]} title={TOPPER_ART[t][1]}><Topper e={t} /></button>
            ))}
          </div>
        )}
        {step === 2 && (
          <div ref={thumbRow} className="thumb-row trees" role="radiogroup" aria-label="Kiểu cây">
            {TREE_STYLES.map((s, i) => (
              <button key={s.id} type="button" role="radio" aria-checked={i === styleI} className={i === styleI ? 'on' : ''} onClick={() => setStyleI(i)}>
                <Image src={`/trees/tree-${s.id}.webp`} width={80} height={107} alt="" draggable={false} />
                <span>{s.name}</span>
              </button>
            ))}
          </div>
        )}
        {step === 4 && (
          <div ref={thumbRow} className="thumb-row" role="radiogroup" aria-label="Phông nền">
            {SCENES.map((s, i) => (
              <button key={s.id} type="button" role="radio" aria-checked={i === sceneI} className={i === sceneI ? 'on' : ''} onClick={() => setSceneI(i)}>
                <Image src={`/scenes/${s.id}-portrait.webp`} width={80} height={173} alt="" draggable={false} />
                <span>{s.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="wiz-foot">
        {step < 4 ? (
          <button type="button" className="btn btn-red btn-block" disabled={!name.trim()} onClick={() => setStep(step + 1)}>Tiếp <Arrow /></button>
        ) : (
          <SaveButton editing={editing} />
        )}
      </div>
    </form>
  );
}
