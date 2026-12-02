import { useState } from "react";
import {
  Tank3DPreview,
  type BentukKolam,
  type DimensiKolam,
} from "../Section2";
import InputSatuan from "../../InputSatuan";
import { parseLocalizedNumber } from "../../../utils/number";

export type JenisIkan = "lele" | "nila";

interface Section3Props {
  ikan: JenisIkan;
  bentuk: BentukKolam;
  volumeKolam: number;
  volumeAir: number;
  dimensiKolam: DimensiKolam;
  onKembali: () => void;
  onHitung: (
    tebarAwal: number,
    survivalRate: number,
    bobotTarget: number,
    suhu: number,
    kedalamanDifuser: number,
  ) => void;
}

export default function Section3({
  ikan,
  bentuk,
  volumeKolam,
  volumeAir,
  dimensiKolam,
  onKembali,
  onHitung,
}: Section3Props) {
  const [dikonfirmasi, setDikonfirmasi] = useState(false);
  const [tebarAwal, setTebarAwal] = useState("");
  const [survivalRate, setSurvivalRate] = useState("");
  const [bobotTarget, setBobotTarget] = useState("");
  const [suhu, setSuhu] = useState("");
  const [kedalamanDifuser, setKedalamanDifuser] = useState("");

  const previewBak = (() => {
    switch (dimensiKolam.shape) {
      case "persegi":
      case "persegi-panjang":
        return (
          <Tank3DPreview
            shape="persegi"
            fish={ikan}
            length={dimensiKolam.length}
            width={dimensiKolam.width}
            diameter={1}
            upperHeight={dimensiKolam.height}
            coneHeight={0}
            waterDepth={dimensiKolam.waterDepth}
          />
        );
      case "lingkaran":
        return (
          <Tank3DPreview
            shape="lingkaran"
            fish={ikan}
            length={1}
            width={1}
            diameter={dimensiKolam.diameter}
            upperHeight={dimensiKolam.height}
            coneHeight={0}
            waterDepth={dimensiKolam.waterDepth}
          />
        );
      case "kerucut":
        return (
          <Tank3DPreview
            shape="kerucut"
            fish={ikan}
            length={1}
            width={1}
            diameter={dimensiKolam.diameter}
            upperHeight={dimensiKolam.upperHeight}
            coneHeight={dimensiKolam.coneHeight}
            waterDepth={dimensiKolam.waterDepth}
          />
        );
      case "custom":
        return (
          <div className="flex h-[260px] items-center justify-center text-center text-sm text-slate-300">
            Visualisasi 3D tidak tersedia untuk ukuran custom.
          </div>
        );
    }
  })();

  const hitungHasil = () => {
    const tebar = parseLocalizedNumber(tebarAwal);
    const sr = parseLocalizedNumber(survivalRate);
    const bobot = parseLocalizedNumber(bobotTarget);
    const suhuValue = parseLocalizedNumber(suhu);
    const kedalamanDifuserValue = parseLocalizedNumber(kedalamanDifuser);

    if (
      !Number.isFinite(tebar) ||
      !Number.isFinite(sr) ||
      !Number.isFinite(bobot) ||
      tebar < 0 ||
      sr < 0 ||
      sr > 100 ||
      bobot < 0
    ) {
      alert(
        "Masukkan tebar awal, survival rate (1-100%), dan bobot target yang valid.",
      );
      return;
    }

    if (
      !suhu ||
      !kedalamanDifuser ||
      !Number.isFinite(suhuValue) ||
      !Number.isFinite(kedalamanDifuserValue) ||
      suhuValue < 0 ||
      suhuValue > 34 ||
      kedalamanDifuserValue <= 0
    ) {
      alert(
        "Masukkan suhu antara 0-34 °C dan kedalaman difuser lebih dari 0 cm.",
      );
      return;
    }

    onHitung(tebar, sr, bobot, suhuValue, kedalamanDifuserValue);
  };

  return (
    <section className="flex gap-35 px-6 text-white">
      <div className="w-full max-w-[520px]">
        <h3 className="text-3xl font-bold">Informasi Bak</h3>

        <div className="mt-4 rounded-xl border border-white/10 bg-[#242442] p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-xl font-bold">
              {bentuk === "persegi-panjang"
                ? "Persegi Panjang"
                : bentuk.charAt(0).toUpperCase() + bentuk.slice(1)}
            </p>
            <p className="text-sm text-slate-300">
              Ikan dipilih:{" "}
              <span className="font-semibold capitalize text-white">
                {ikan}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <div className="min-w-0">{previewBak}</div>
            <div className="flex flex-col gap-5 pr-1">
              <div className="flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="text-6xl font-extralight leading-[0.8] text-cyan-300"
                >
                  {"{"}
                </span>
                <div>
                  <p className="text-xs text-slate-300">Volume Bak</p>
                  <p className="whitespace-nowrap text-lg font-bold text-green-300">
                    {volumeKolam.toLocaleString("id-ID", {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    })}{" "}
                    m³
                  </p>
                  <p className="whitespace-nowrap text-lg text-green-200">
                    {(volumeKolam * 1000).toLocaleString("id-ID", {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    })}{" "}
                    L
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <span
                  aria-hidden="true"
                  className="text-6xl font-extralight leading-[0.8] text-sky-300"
                >
                  {"{"}
                </span>
                <div>
                  <p className="text-xs text-slate-300">Volume Air</p>
                  <p className="whitespace-nowrap text-lg font-bold text-sky-300">
                    {volumeAir.toLocaleString("id-ID", {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    })}{" "}
                    m³
                  </p>
                  <p className="whitespace-nowrap text-lg text-sky-200">
                    {(volumeAir * 1000).toLocaleString("id-ID", {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    })}{" "}
                    L
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 gap-3 flex justify-center">
          <button
            type="button"
            onClick={onKembali}
            className="rounded-lg bg-[#efc07b] px-5 py-2 font-bold text-[#1a1a2e] hover:bg-[#f5cf9a] cursor-pointer"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={() => setDikonfirmasi(true)}
            disabled={dikonfirmasi}
            className="rounded-lg bg-[#efc07b] px-5 py-2 font-bold text-[#1a1a2e] hover:bg-[#f5cf9a] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {dikonfirmasi ? "Sudah Dikonfirmasi" : "Konfirmasi"}
          </button>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <label
          htmlFor="tebarAwal"
          className={`mb-2 block text-lg font-semibold ${dikonfirmasi ? "" : "opacity-50"}`}
        >
          Tebar Awal
        </label>
        <InputSatuan
          id="tebarAwal"
          value={tebarAwal}
          onChange={setTebarAwal}
          placeholder="Masukkan jumlah tebar awal"
          satuan="ekor"
          min={0}
          disabled={!dikonfirmasi}
        />
        <label
          htmlFor="survivalRate"
          className={`mb-2 block text-lg font-semibold ${dikonfirmasi ? "" : "opacity-50"}`}
        >
          Target Survival Rate
        </label>
        <InputSatuan
          id="survivalRate"
          value={survivalRate}
          onChange={setSurvivalRate}
          placeholder="Masukkan target survival rate"
          satuan="%"
          min={0}
          max={100}
          step={0.1}
          disabled={!dikonfirmasi}
        />
        <label
          htmlFor="bobotTarget"
          className={`mb-2 block text-lg font-semibold ${dikonfirmasi ? "" : "opacity-50"}`}
        >
          Bobot Target
        </label>
        <InputSatuan
          id="bobotTarget"
          value={bobotTarget}
          onChange={setBobotTarget}
          placeholder="Masukkan bobot target"
          satuan="g"
          min={0}
          disabled={!dikonfirmasi}
        />
        <label
          htmlFor="suhu"
          className={`mb-2 block text-lg font-semibold ${dikonfirmasi ? "" : "opacity-50"}`}
        >
          Suhu (T)
        </label>
        <InputSatuan
          id="suhu"
          value={suhu}
          onChange={setSuhu}
          placeholder="Masukkan suhu"
          satuan="°C"
          min={0}
          max={34}
          disabled={!dikonfirmasi}
        />
        <label
          htmlFor="kedalamanDifuser"
          className={`mb-2 block text-lg font-semibold ${dikonfirmasi ? "" : "opacity-50"}`}
        >
          Kedalaman Difuser (D)
        </label>
        <InputSatuan
          id="kedalamanDifuser"
          value={kedalamanDifuser}
          onChange={setKedalamanDifuser}
          placeholder="Masukkan kedalaman difuser"
          satuan="cm"
          min={0}
          disabled={!dikonfirmasi}
        />
        <button
          type="button"
          onClick={hitungHasil}
          disabled={!dikonfirmasi}
          className="mt-2 rounded-lg cursor-pointer bg-green-500 px-5 py-2 font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-700 disabled:text-gray-400"
        >
          Hitung
        </button>
      </div>
    </section>
  );
}
