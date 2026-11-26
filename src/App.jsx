import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  ContactShadows,
  ScrollControls,
  useScroll,
  useGLTF,
  useProgress,
  Html,
} from "@react-three/drei";
import * as THREE from "three";
import Overlay from "./components2/Overlay";

// Set to true to click on a product and print annotation offsets in the Console (F12).
// Set back to false when you've finished placing the dots.
const DEBUG_CLICK = true;

// Fill ONE of these in to turn on the "Enquire" button on every product.
// whatsapp: country code + number, digits only (for example "2348012345678")
// email: your email address
const CONTACT = { whatsapp: "", email: "" };

const REDUCED =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const GAP = 7; // vertical distance between products
const SIDE_SHIFT = 1.8; // how far the product sits off-centre

const COLORS = [
  { name: "Burgundy", hex: "#7a1f2b" },
  { name: "Ivory", hex: "#e8dfd0" },
  { name: "Black", hex: "#1a1a1a" },
  { name: "Tan", hex: "#a8703f" },
];

const STAGE_DEFAULT = "#16110d";
const TINTS = ["#1b1511", "#17120f", "#14171a", "#1e1214", "#1a1312", "#121614", "#171310"];
const TYPE_LABELS = { bag: "Bags", shoe: "Shoes", clothing: "Clothing", accessory: "Accessories" };

const DEFAULT_DESCRIPTION =
  "Clean lines, considered proportions and a finish that rewards a closer look.";

// To add a product: add one entry, keeping products of the same type together.
// type: "bag" | "shoe" | "clothing" | "accessory"
// Optional: description, size (default 2.5), rotation [x, y, z], tint "#hex"
// offset = [x, y, z] of the annotation dot relative to the product's centre.
//
// Clothes and accessories: copy a block like this after the shoes, and put the
// model in its own folder under public/models/ (for example public/models/jacket/).
//
// {
//   name: "Tailored Jacket",
//   type: "clothing",
//   url: "/models/jacket/scene.gltf",
//   size: 3.2,
//   description: "A short, elegant description.",
//   annotations: [
//     { offset: [0, 0.4, 0.4], side: "right", title: "Lapel", text: "Describe the detail." },
//     { offset: [-0.8, -0.3, 0.3], side: "left", title: "Cuff", text: "Describe the detail." },
//   ],
// },
const PRODUCTS = [
  {
    name: "Noir Chain Bag",
    type: "bag",
    url: "/models/bag/scene.gltf",
    description:
      "Soft, structured suede, a hand-finished gold chain and a detachable strap, made to move easily from day to night.",
    annotations: [
      { offset: [0, -0.1, 0.4], side: "right", title: "Suede body", text: "Soft, structured suede with a clean silhouette." },
      { offset: [-0.55, 0, 0.35], side: "left", title: "Gold chain", text: "Hand-finished chain, light but strong." },
      { offset: [1.15, 0.2, 0], side: "right", title: "Adjustable strap", text: "Detachable strap with gold hardware." },
    ],
  },
  {
    name: "Structured Handbag",
    type: "bag",
    url: "/models/dior/scene.gltf",
    description:
      "An architectural silhouette with clean edges and a finish that holds its shape from morning to midnight.",
    annotations: [
      { offset: [0, 0.1, 0.4], side: "right", title: "Structured form", text: "Firm construction that keeps its silhouette." },
      { offset: [0.9, -0.2, 0.3], side: "left", title: "Signature hardware", text: "Polished fittings, finished by hand." },
    ],
  },
  {
    name: "Quilted Handbag",
    type: "bag",
    url: "/models/chanel/scene.gltf",
    description:
      "Textured leather, a woven chain strap and a softly rounded flap, light enough to carry all day.",
    annotations: [
      { offset: [0, 0.1, 0.4], side: "right", title: "Textured leather", text: "A tactile grain with a soft, refined sheen." },
      { offset: [-0.9, -0.2, 0.3], side: "left", title: "Chain strap", text: "Wear it on the shoulder or doubled up in the hand." },
    ],
  },
  {
    name: "Woven Tote",
    type: "bag",
    url: "/models/woven/scene.gltf",
    description: "An open weave with an easy shape, made for long days and warm evenings.",
    annotations: [
      { offset: [0, 0, 0.4], side: "right", title: "Hand-woven body", text: "Each strand interlaced for strength and texture." },
      { offset: [0.7, 0.5, 0.3], side: "left", title: "Rolled handles", text: "Soft handles that sit comfortably on the shoulder." },
    ],
  },
  {
    name: "Stiletto Pump",
    type: "shoe",
    url: "/models/shoe/scene.gltf",
    switchable: true,
    description:
      "A mirror-gloss upper and a slim, balanced heel. Choose your finish below and watch it change.",
    annotations: [
      { offset: [0, 0.2, 0.2], side: "right", title: "Patent finish", text: "Mirror-gloss upper that catches the light." },
      { offset: [-0.95, -0.7, 0], side: "left", title: "Stiletto heel", text: "Slim, balanced heel built for all-day wear." },
    ],
  },
  {
    name: "Platform Heel",
    type: "shoe",
    url: "/models/louboutin/scene.gltf",
    description:
      "A sculpted platform and a high, steady heel that adds height without losing balance.",
    annotations: [
      { offset: [0, 0, 0.3], side: "right", title: "Platform sole", text: "A raised sole for comfort and presence." },
      { offset: [-0.9, -0.6, 0], side: "left", title: "Sculpted heel", text: "A strong, sculpted line from sole to ground." },
    ],
  },
  {
    name: "Strappy Sandal",
    type: "shoe",
    url: "/models/sandal/scene.gltf",
    description:
      "Slender straps that curve around the foot, finished with a slim heel for an easy evening look.",
    annotations: [
      { offset: [0, 0.2, 0.3], side: "right", title: "Curved straps", text: "Fine straps that follow the shape of the foot." },
      { offset: [-0.9, -0.6, 0], side: "left", title: "Slim heel", text: "A narrow heel with a confident stance." },
    ],
  },
];

// ---- Build camera shots and annotations automatically ----
// side: -1 = product sits on the right of the screen, +1 = on the left, 0 = centred
const SHOTS = [];
const SHOT_PRODUCT = [];
const SHOT_FULL = [];
const ANNS = [];
const SECTION_SHOT = {};
const PRODUCT_FIRST = [];
let SWITCH_RANGE = null;

function addShot(shot, productIndex, isFull = false) {
  SHOTS.push(shot);
  SHOT_PRODUCT.push(productIndex);
  SHOT_FULL.push(isFull);
  return SHOTS.length - 1;
}

addShot({ pos: [0, 0.5, 7], look: [0, 1.4, 0], side: -1 }, -1); // hero

PRODUCTS.forEach((p, i) => {
  const y = -i * GAP;
  const side = i % 2 === 0 ? -1 : 1;

  const first = addShot({ pos: [0, y + 0.4, 6.5], look: [0, y, 0], side }, i, true);
  PRODUCT_FIRST[i] = first;
  if (!(p.type in SECTION_SHOT)) SECTION_SHOT[p.type] = first;

  let last = first;
  p.annotations.forEach((a, ai) => {
    const lx = a.offset[0];
    const ly = y + a.offset[1];
    last = addShot({ pos: [lx, ly + 0.2, 4.4], look: [lx, ly, 0], side: 0 }, i);
    ANNS.push({
      key: `${i}-${ai}`,
      num: ai + 1,
      position: [lx, ly, a.offset[2]],
      shot: last,
      side: a.side,
      title: a.title,
      text: a.text,
    });
  });

  if (p.switchable) SWITCH_RANGE = [first, last];
});

const Y_LAST = -(PRODUCTS.length - 1) * GAP;
addShot({ pos: [0, Y_LAST + 0.5, 11], look: [0, Y_LAST - 1.2, 0], side: 0 }, -1); // closing

const LAST = SHOTS.length - 1;
const STEP = 1 / LAST;
const PAGES = Math.max(6, Math.round(LAST * 0.8));

const SECTION_OFFSETS = {};
Object.keys(SECTION_SHOT).forEach((k) => {
  SECTION_OFFSETS[k] = SECTION_SHOT[k] * STEP;
});
PRODUCTS.forEach((_, i) => {
  SECTION_OFFSETS[`p${i}`] = PRODUCT_FIRST[i] * STEP;
});
window.__products = PRODUCTS.map((p) => p.name);
window.__sections = Object.keys(SECTION_SHOT).map((k) => ({
  to: k,
  label: TYPE_LABELS[k] || k,
}));

// Smoothed scroll position (gives the heavy, inertial feel)
const SMOOTH = { v: 0 };

const pad = (n) => String(n).padStart(2, "0");

function enquiryLink(name) {
  const msg = encodeURIComponent(`Hello Celine Atelier, I'd like to enquire about the ${name}.`);
  if (CONTACT.whatsapp) return `https://wa.me/${CONTACT.whatsapp}?text=${msg}`;
  if (CONTACT.email)
    return `mailto:${CONTACT.email}?subject=${encodeURIComponent("Enquiry: " + name)}&body=${msg}`;
  return "";
}

function getOffset(scroll) {
  const el = scroll.el;
  const max = el.scrollHeight - el.clientHeight;
  return max > 0 ? el.scrollTop / max : 0;
}

function Loader() {
  const { progress } = useProgress();
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (progress >= 100) {
      document.body.classList.add("is-ready");
      const t = setTimeout(() => setGone(true), 1000);
      return () => clearTimeout(t);
    }
  }, [progress]);

  if (gone) return null;

  return (
    <div
      className="loader"
      style={{
        opacity: progress >= 100 ? 0 : 1,
        pointerEvents: progress >= 100 ? "none" : "auto",
      }}
    >
      <div className="loader-mark">
        CELINE <em>Atelier</em>
      </div>
      <div className="loader-line">
        <div className="loader-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="loader-pct">{Math.round(progress)}%</div>
    </div>
  );
}

function ScrollBridge() {
  const scroll = useScroll();
  useEffect(() => {
    window.__goTo = (target) => {
      const offset = typeof target === "string" ? SECTION_OFFSETS[target] ?? 0 : target;
      const el = scroll.el;
      el.scrollTo({
        top: offset * (el.scrollHeight - el.clientHeight),
        behavior: "smooth",
      });
    };
  }, [scroll]);
  return null;
}

function OverlayFade() {
  const lastProduct = useRef(-2);

  useFrame(() => {
    const o = SMOOTH.v;
    const hero = document.getElementById("overlay-hero");
    const coll = document.getElementById("overlay-collection");
    const sw = document.getElementById("swatches");
    const fill = document.getElementById("progress-fill");
    const stage = document.getElementById("stage");
    const chapter = document.getElementById("chapter");

    if (hero) hero.style.opacity = 1 - THREE.MathUtils.smoothstep(o, 0, STEP * 0.6);

    if (coll) {
      const v = THREE.MathUtils.smoothstep(o, 1 - STEP * 0.8, 1 - STEP * 0.1);
      coll.style.opacity = v;
      coll.style.pointerEvents = v > 0.5 ? "auto" : "none";
    }

    if (sw && SWITCH_RANGE) {
      const a = SWITCH_RANGE[0] * STEP;
      const b = SWITCH_RANGE[1] * STEP;
      const v =
        THREE.MathUtils.smoothstep(o, a - STEP * 0.2, a + STEP * 0.3) *
        (1 - THREE.MathUtils.smoothstep(o, b - STEP * 0.3, b + STEP * 0.2));
      sw.style.opacity = v;
      sw.style.pointerEvents = v > 0.5 ? "auto" : "none";
    }

    if (fill) fill.style.transform = `scaleY(${o})`;

    const si = Math.max(0, Math.min(LAST, Math.round(o * LAST)));
    const pi = SHOT_PRODUCT[si];

    if (pi !== lastProduct.current) {
      lastProduct.current = pi;
      const narrow = window.innerWidth < 760;

      const cur = document.getElementById("rail-cur");
      if (cur) cur.textContent = pi >= 0 ? pad(pi + 1) : o < 0.5 ? "00" : pad(PRODUCTS.length);

      if (stage) {
        stage.style.backgroundColor =
          pi >= 0 ? PRODUCTS[pi].tint || TINTS[pi % TINTS.length] : STAGE_DEFAULT;
        const onLeftText = pi % 2 === 0; // text left => product right
        stage.style.setProperty(
          "--sx",
          narrow ? "50%" : pi >= 0 ? (onLeftText ? "70%" : "30%") : o < 0.5 ? "70%" : "50%"
        );
      }

      if (pi >= 0) {
        const num = document.getElementById("ch-num");
        const type = document.getElementById("ch-type");
        const name = document.getElementById("ch-name");
        const desc = document.getElementById("ch-desc");
        const enq = document.getElementById("ch-enquire");
        if (num) num.textContent = pad(pi + 1);
        if (type) type.textContent = TYPE_LABELS[PRODUCTS[pi].type] || "";
        if (name) name.textContent = PRODUCTS[pi].name;
        if (desc) desc.textContent = PRODUCTS[pi].description || DEFAULT_DESCRIPTION;
        if (chapter) chapter.dataset.side = pi % 2 === 0 ? "left" : "right";
        if (enq) {
          const href = enquiryLink(PRODUCTS[pi].name);
          enq.href = href || "#";
          enq.style.display = href ? "flex" : "none";
        }
      }
    }

    if (chapter) {
      let op = 0;
      if (pi >= 0) {
        const d = Math.abs(o - PRODUCT_FIRST[pi] * STEP);
        op = 1 - THREE.MathUtils.smoothstep(d, STEP * 0.25, STEP * 0.75);
      }
      chapter.style.opacity = op;
      chapter.style.pointerEvents = op > 0.6 ? "auto" : "none";
      chapter.style.setProperty("--ty", `${(1 - op) * 16}px`);
    }
  });

  return null;
}

function CameraRig() {
  const scroll = useScroll();
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const currentLook = useRef(new THREE.Vector3(-SIDE_SHIFT, 1.4, 0));
  const tmp = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    SMOOTH.v = THREE.MathUtils.damp(SMOOTH.v, getOffset(scroll), REDUCED ? 12 : 3, delta);

    const t = SMOOTH.v * LAST;
    const i = Math.min(Math.floor(t), LAST - 1);
    const f = THREE.MathUtils.smoothstep(t - i, 0, 1);
    const a = SHOTS[i];
    const b = SHOTS[i + 1];

    // On narrow screens the product stays centred
    const aspect = state.size.width / state.size.height;
    const shiftScale = THREE.MathUtils.clamp((aspect - 0.8) / 0.7, 0, 1);
    const off = THREE.MathUtils.lerp(a.side, b.side, f) * SIDE_SHIFT * shiftScale;

    targetPos.current.set(...a.pos).lerp(tmp.current.set(...b.pos), f);
    targetLook.current.set(...a.look).lerp(tmp.current.set(...b.look), f);
    targetPos.current.x += off;
    targetLook.current.x += off;

    const k = 1 - Math.exp(-6 * delta);
    state.camera.position.lerp(targetPos.current, k);
    currentLook.current.lerp(targetLook.current, k);
    state.camera.lookAt(currentLook.current);
  });

  return null;
}

function Annotation({ position, shot, num, side, title, text }) {
  const ref = useRef();
  const at = shot * STEP;

  useFrame(() => {
    if (!ref.current) return;
    const d = Math.abs(SMOOTH.v - at);
    ref.current.style.opacity = 1 - THREE.MathUtils.smoothstep(d, STEP * 0.15, STEP * 0.5);
  });

  const left = side === "left";

  return (
    <Html position={position} zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
      <div
        ref={ref}
        style={{
          opacity: 0,
          display: "flex",
          alignItems: "center",
          flexDirection: left ? "row-reverse" : "row",
          transform: left ? "translate(calc(-100% + 5px), -50%)" : "translate(-5px, -50%)",
          width: "max-content",
        }}
      >
        <div
          className="atelier-dot"
          style={{ width: 10, height: 10, borderRadius: "50%", background: "#c9a96b", flexShrink: 0 }}
        />
        <div style={{ width: 54, height: 1, background: "rgba(201,169,107,0.75)" }} />
        <div
          style={{
            width: 220,
            padding: "14px 18px",
            background: "rgba(14,11,9,0.78)",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(201,169,107,0.4)",
            color: "#f1eadc",
          }}
        >
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9, letterSpacing: "0.3em", color: "#c9a96b", marginBottom: 8 }}>
            {pad(num)}
          </div>
          <div style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 400, fontSize: 23, lineHeight: 1.05, marginBottom: 8 }}>
            {title}
          </div>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 300, fontSize: 11.5, lineHeight: 1.6, opacity: 0.72 }}>
            {text}
          </div>
        </div>
      </div>
    </Html>
  );
}

function Product({ url, position, rotation, size = 2.5, color, index }) {
  const { scene } = useGLTF(url);
  const holder = useRef();
  const focus = useRef(0);

  const fitted = useMemo(() => {
    const clone = scene.clone(true);

    if (color) {
      clone.traverse((child) => {
        if (child.isMesh) {
          child.material = child.material.clone();
          child.material.color.set(color);
        }
      });
    }

    const box = new THREE.Box3().setFromObject(clone);
    const dims = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    clone.position.sub(center);

    const group = new THREE.Group();
    group.add(clone);
    group.scale.setScalar(size / Math.max(dims.x, dims.y, dims.z));
    return group;
  }, [scene, size, color]);

  // Slow sway while this product is in its full-view shot
  useFrame((state, delta) => {
    if (!holder.current) return;
    const si = Math.max(0, Math.min(LAST, Math.round(SMOOTH.v * LAST)));
    const target = SHOT_FULL[si] && SHOT_PRODUCT[si] === index ? 1 : 0;
    focus.current = THREE.MathUtils.damp(focus.current, target, 3, delta);
    const base = rotation ? rotation[1] : 0;
    const sway = REDUCED ? 0 : Math.sin(state.clock.elapsedTime * 0.7) * 0.28 * focus.current;
    holder.current.rotation.y = base + sway;
  });

  const handleClick = DEBUG_CLICK
    ? (e) => {
        e.stopPropagation();
        const p = e.point;
        console.log(
          `offset: [${(p.x - position[0]).toFixed(2)}, ${(p.y - position[1]).toFixed(2)}, ${(p.z - position[2]).toFixed(2)}]`
        );
      }
    : undefined;

  return (
    <group ref={holder} position={position} rotation={rotation} onClick={handleClick}>
      <primitive object={fitted} />
    </group>
  );
}

function Swatches({ value, onChange }) {
  return (
    <div id="swatches" className="swatches">
      <span>Finish</span>
      {COLORS.map((c) => (
        <button
          key={c.hex}
          title={c.name}
          aria-label={c.name}
          className={`swatch${value === c.hex ? " on" : ""}`}
          style={{ background: c.hex }}
          onClick={() => onChange(c.hex)}
        />
      ))}
    </div>
  );
}

function Chapter() {
  return (
    <div id="chapter" className="chapter" data-side="left">
      <div id="ch-num" className="ch-num" />
      <div id="ch-type" className="ch-type" />
      <div id="ch-name" className="ch-name" />
      <div id="ch-desc" className="ch-desc" />
      <a id="ch-enquire" className="ch-enquire" href="#" style={{ display: "none" }}>
        Enquire <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}

function Rail() {
  return (
    <div className="rail">
      <span id="rail-cur">00</span>
      <div className="rail-line">
        <div id="progress-fill" />
      </div>
      <span>{pad(PRODUCTS.length)}</span>
    </div>
  );
}

export default function App() {
  const [heelColor, setHeelColor] = useState(COLORS[0].hex);

  return (
    <div id="stage" className="stage">
      <Canvas camera={{ position: [-SIDE_SHIFT, 0.5, 7], fov: 40 }}>
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 6, 4]} intensity={1.7} />
        <directionalLight position={[-4, 2, -3]} intensity={0.5} />
        <directionalLight position={[0, 3, -6]} intensity={1.2} color="#ffd9a0" />

        <Environment resolution={256}>
          <Lightformer form="rect" intensity={2.2} position={[0, 5, -6]} scale={[14, 4, 1]} />
          <Lightformer form="rect" intensity={1.4} position={[-6, 1, 2]} scale={[4, 6, 1]} color="#ffe2b8" />
          <Lightformer form="rect" intensity={1.4} position={[6, 1, 2]} scale={[4, 6, 1]} />
          <Lightformer form="ring" intensity={1.2} position={[0, 2, 6]} scale={4} />
        </Environment>

        <ScrollControls pages={PAGES}>
          <CameraRig />
          <OverlayFade />
          <ScrollBridge />
          <Suspense fallback={null}>
            {PRODUCTS.map((p, i) => (
              <Product
                key={p.url}
                index={i}
                url={p.url}
                size={p.size}
                rotation={p.rotation}
                color={p.switchable ? heelColor : p.color}
                position={[0, -i * GAP, 0]}
              />
            ))}
          </Suspense>

          {ANNS.map(({ key, ...rest }) => (
            <Annotation key={key} {...rest} />
          ))}
        </ScrollControls>

        {PRODUCTS.map((p, i) => (
          <ContactShadows
            key={p.url}
            position={[0, -i * GAP - 0.8, 0]}
            opacity={0.6}
            scale={4.5}
            blur={2.5}
            far={3}
            color="#000000"
          />
        ))}
      </Canvas>

      <div className="frame" />
      <Overlay />
      <Chapter />
      <Rail />
      <Swatches value={heelColor} onChange={setHeelColor} />
      <Loader />
    </div>
  );
}
