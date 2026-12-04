'use client';
import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { createTree } from '../actions';
import { ORNAMENTS, SCENES, TOPPER_ART, TOPPERS, TREE_STYLES } from '../catalog';
import Icon from '../components/Icon';
import Scene from '../components/Scene';
import Topper from '../components/Topper';
import TreeArt from '../components/TreeArt';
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

function SaveButton() {
  const { pending } = useFormStatus();
  return <button className="btn btn-red btn-block" disabled={pending}>{pending ? 'Đang tạo…' : <>Lưu cây của tôi <Arrow /></>}</button>;
}

export default function CreateWizard({ initialStyle, initialName = '' }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(initialName);
  const [styleI, setStyleI] = useState(Math.max(0, TREE_STYLES.findIndex((s) => s.id === initialStyle)));
  const [topper, setTopper] = useState(TOPPERS[0]);
  const [charmI, setCharmI] = useState(0);
  const [sceneI, setSceneI] = useState(0);
  const cycle = (set, len) => (d) => set((i) => (i + d + len) % len);
  const style = TREE_STYLES[styleI];
  // The snowman has no topper; step 3 picks a charm for its arm instead (stored in the same column).
  const snowman = style.id === 'snowman';
  const charm = ORNAMENTS[charmI];
  const scene = SCENES[sceneI];

  return (
    <form className="wizard" action={createTree}>
      <WizardHeader title="Cây mới" step={step} total={4} onBack={step > 1 ? () => setStep(step - 1) : null} closeHref="/" />
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="style" value={style.id} />
      <input type="hidden" name="topper" value={snowman ? charm.emoji : topper} />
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
            index={step === 2 ? styleI : step === 3 ? (snowman ? charmI : TOPPERS.indexOf(topper)) : sceneI}
            total={step === 2 ? TREE_STYLES.length : step === 3 ? (snowman ? ORNAMENTS.length : TOPPERS.length) : SCENES.length}
            onMove={step === 2 ? cycle(setStyleI, TREE_STYLES.length) : step === 3 ? (snowman ? cycle(setCharmI, ORNAMENTS.length) : (d) => setTopper(TOPPERS[(TOPPERS.indexOf(topper) + d + TOPPERS.length) % TOPPERS.length])) : cycle(setSceneI, SCENES.length)}
          >
            <Scene scene={step === 4 ? scene.id : 'pines'}>
              <TreeArt style={style.id} topper={snowman ? charm.emoji : topper} three className="preview-tree" />
            </Scene>
          </Carousel>
        )}
        {step === 3 && snowman && (
          <fieldset className="orn-grid">
            <legend>Charm đeo trên tay người tuyết</legend>
            {ORNAMENTS.map((o, i) => (
              <label key={o.emoji} title={o.name}>
                <input type="radio" name="charm-pick" checked={i === charmI} onChange={() => setCharmI(i)} aria-label={o.name} />
                <span><Icon e={o.emoji} /></span>
              </label>
            ))}
          </fieldset>
        )}
        {step === 3 && !snowman && (
          <div className="topper-row" role="radiogroup" aria-label="Đỉnh cây">
            {TOPPERS.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={t === topper} className={t === topper ? 'on' : ''} onClick={() => setTopper(t)} aria-label={TOPPER_ART[t][1]} title={TOPPER_ART[t][1]}><Topper e={t} /></button>
            ))}
          </div>
        )}
      </div>

      <div className="wiz-foot">
        {step < 4 ? (
          <button type="button" className="btn btn-red btn-block" disabled={!name.trim()} onClick={() => setStep(step + 1)}>Tiếp <Arrow /></button>
        ) : (
          <SaveButton />
        )}
      </div>
    </form>
  );
}
