"use client";

import { useEffect, useRef, useState } from "react";
import s from "@/app/capa/capa.module.css";

/** Simulação da capa com o nome e a foto da pessoa. A foto fica só no navegador dela. */
export default function CoverMaker() {
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo)), [photo]);

  function choose(f?: File) {
    if (!f) return;
    setError("");
    setPhoto(URL.createObjectURL(f));
  }

  function tilt(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    e.currentTarget.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
    e.currentTarget.style.setProperty("--ry", `${(x - 0.5) * 18}deg`);
    e.currentTarget.style.setProperty("--gx", `${x * 100}%`);
  }
  function flat(e: React.PointerEvent<HTMLDivElement>) {
    for (const v of ["--rx", "--ry"]) e.currentTarget.style.setProperty(v, "0deg");
  }

  return (
    <div className={s.maker} data-rev>
      <div className={s.makerText}>
        <h2 className={s.h2}>Veja como fica a sua capa</h2>
        <p className={s.body}>
          Escreva seu nome, sua área e escolha uma foto. É uma simulação: na edição final, a equipe trata a foto e faz a composição.
        </p>

        <div className={s.fields}>
          <label className={s.field}>
            Seu nome
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={32} autoComplete="name" placeholder="Ana Ribeiro" />
          </label>
          <label className={s.field}>
            Sua área
            <input value={area} onChange={(e) => setArea(e.target.value)} maxLength={30} placeholder="Direito empresarial" />
          </label>
          <div>
            <button type="button" className={s.photoBtn} onClick={() => file.current?.click()}>
              {photo ? "Trocar a foto" : "Escolher uma foto"}
            </button>
            <input
              ref={file}
              type="file"
              accept="image/*"
              hidden
              aria-label="Foto para a simulação da capa"
              onChange={(e) => {
                choose(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <p className={s.note}>A foto não é enviada. Ela aparece só na sua tela.</p>
            {error && (
              <p role="alert" className={s.error}>
                {error}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className={s.mockWrap}>
        <div className={s.mock} onPointerMove={tilt} onPointerLeave={flat} role="img" aria-label={`Simulação de capa: ${name || "seu nome"}, ${area || "sua área"}`}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- arquivo local da pessoa, sem otimização possível
            <img
              src={photo}
              key={photo}
              alt=""
              className={s.mockPhoto}
              onError={() => {
                setPhoto(null);
                setError("Não foi possível abrir essa imagem. Use uma foto JPG ou PNG.");
              }}
            />
          ) : (
            <svg className={s.mockShape} viewBox="0 0 100 100" aria-hidden="true">
              <path d="M50 14c11 0 18 8.5 18 20.5 0 9-4 17-9.5 21v6.5c3 5 27.5 6 33.5 22l4 16H4l4-16c6-16 30.5-17 33.5-22v-6.5C36 51.5 32 43.5 32 34.5 32 22.5 39 14 50 14z" />
            </svg>
          )}
          <div className={s.mockShade} />
          <div className={s.mockHead}>
            <span>EMPREENDE</span>
            <small>
              <i>Próxima edição</i>
              <i>Exclusive Monatiza</i>
            </small>
          </div>
          <div className={s.mockLines}>
            <b>Empreendedorismo</b>
            <b className={s.mockArea}>{area || "Sua área"}</b>
          </div>
          <div className={s.mockName}>{name || "Seu nome"}</div>
          <div className={s.mockGlare} />
        </div>
      </div>
    </div>
  );
}
