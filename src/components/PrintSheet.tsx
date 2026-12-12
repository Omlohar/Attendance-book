import React from 'react';
import type { AttendanceEntry } from '../types';
import type { LangDict } from '../i18n';
import { getAttDays, getAttText, todayStr } from '../utils/ledgerHelpers';

interface PrintSheetProps {
  d: LangDict;
  logoUrl: string;
  rows: AttendanceEntry[];
  periodTxt: string;
  workerName: string;
  workerFilter?: string;
  workerCat: string;
}

export const PrintSheet: React.FC<PrintSheetProps> = ({
  d,
  logoUrl,
  rows,
  periodTxt,
  workerName,
  workerFilter = 'all',
  workerCat,
}) => {
  if (!rows.length) return <div id="printSheet" />;

  let tE = 0;
  let tU = 0;
  let tA = 0;
  let tK = 0;

  rows.forEach((r) => {
    tK += Number(r.bhada ?? r.petrol) || 0;
    tE += Number(r.earn) || 0;
    tU += Number(r.paid) || 0;
    tA += getAttDays(r);
  });

  const bal = tE - tU;
  const balTxt = bal < 0 ? `-₹${Math.abs(bal)}` : `₹${bal}`;
  const attClean = `${Number(tA.toFixed(2))} ${d.dayUnit}`;
  const fToday = todayStr().split('-').reverse().join('-');
  const displayWorker = workerFilter !== 'all' ? workerFilter : workerName || d.allWorkers;

  return (
    <div id="printSheet">
      <div className="pdf-head">
        <div className="pdf-brand">
          {logoUrl && <img src={logoUrl} className="pdf-logo" alt="XDS" />}
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#054d44' }}>{d.title}</div>
            <div style={{ fontSize: 11, color: '#475569', fontWeight: 600 }}>{d.tagline}</div>
          </div>
        </div>
        <div className="pdf-meta">
          <div>
            <strong>{d.nameLbl}:</strong> {displayWorker} ({workerCat})
          </div>
          <div>
            <strong>{d.yearLbl}</strong> {periodTxt}
          </div>
          <div>
            <strong>Date:</strong> {fToday}
          </div>
        </div>
      </div>

      <div className="pdf-summary">
        <div className="pdf-card">
          <span>{d.earn}</span>
          <b style={{ color: '#1e40af' }}>₹{tE}</b>
        </div>
        <div className="pdf-card">
          <span>{d.paid}</span>
          <b style={{ color: '#b91c1c' }}>₹{tU}</b>
        </div>
        <div className="pdf-card">
          <span>{d.bal}</span>
          <b style={{ color: '#065f46' }}>{balTxt}</b>
        </div>
        <div className="pdf-card">
          <span>{d.petrolWa}</span>
          <b style={{ color: '#b45309' }}>₹{tK}</b>
        </div>
        <div className="pdf-card">
          <span>{d.attLbl}</span>
          <b style={{ color: '#6d28d9' }}>{attClean}</b>
        </div>
      </div>

      <table className="pdf-table">
        <thead>
          <tr>
            <th style={{ width: 30 }}>#</th>
            <th>{d.head[0]}</th>
            <th>{d.head[1]}</th>
            <th>{d.head[2]}</th>
            <th>{d.head[3]}</th>
            <th>{d.head[4]}</th>
            <th>{d.head[5]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => {
            const kVal = Number(r.bhada ?? r.petrol) || 0;
            const eVal = Number(r.earn) || 0;
            const pVal = Number(r.paid) || 0;
            const fDate = r.date ? r.date.split('-').reverse().join('-') : '-';
            const attTxt = getAttText(r, d);
            const siteCell =
              workerFilter === 'all' && r.workerName ? `${r.site || '-'} (${r.workerName})` : r.site || '-';
            return (
              <tr key={r.id}>
                <td>{idx + 1}</td>
                <td>{fDate}</td>
                <td>{siteCell}</td>
                <td>{attTxt}</td>
                <td>₹{kVal}</td>
                <td style={{ color: '#15803d', fontWeight: 700 }}>₹{eVal}</td>
                <td style={{ color: '#b91c1c', fontWeight: 700 }}>₹{pVal}</td>
              </tr>
            );
          })}
          <tr className="pdf-total-row">
            <td colSpan={3}>{d.totalRow}</td>
            <td>{attClean}</td>
            <td>₹{tK}</td>
            <td>₹{tE}</td>
            <td>₹{tU}</td>
          </tr>
        </tbody>
      </table>

      <div className="pdf-foot">
        <span>X Digital Solution · Created by Pankaj Lohar</span>
        <span>Contact: x.digital.solution.official@gmail.com</span>
      </div>
    </div>
  );
};
