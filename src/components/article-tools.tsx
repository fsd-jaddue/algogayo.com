"use client";

import { useState, type FormEvent } from "react";
import { annualPlanCost, overseasCardCost, parkingVsTransit, passportValidity, switchingCost, tieredElectricity, unitCost } from "@/lib/calculations";

const money = (n: number) => new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 }).format(n);

export function UnitPriceCalculator() {
  const [values, setValues] = useState(["8900", "750", "100", "10900", "1000", "80"]);
  const [unit, setUnit] = useState("g");
  const [result, setResult] = useState<string | null>(null);
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [pa, qa, ua, pb, qb, ub] = values.map(Number);
    const a = unitCost({ price: pa, quantity: qa, usedPercent: ua });
    const b = unitCost({ price: pb, quantity: qb, usedPercent: ub });
    if (a === null || b === null) { setResult("가격·용량·사용 비율을 확인해주세요."); return; }
    const scale = unit === "개" ? 1 : 100;
    const difference = Math.abs(a - b) * scale;
    setResult(`실제 사용하는 ${scale}${unit}당 A는 ${money(a * scale)}원, B는 ${money(b * scale)}원입니다. ${difference < 0.005 ? "두 상품의 사용량당 비용이 같습니다." : `${a < b ? "A" : "B"}가 ${money(difference)}원 저렴합니다.`}`);
  }
  return (
    <section className="article-tool" aria-labelledby="unit-calculator-title">
      <p className="kicker">내 장바구니에 적용하기</p>
      <h2 id="unit-calculator-title">실제로 쓸 양까지 비교하는 계산기</h2>
      <p>쿠폰·배송비를 반영한 결제액과 총용량을 넣으세요. 80% 사용은 20%가 남아 버려진다는 가정입니다. 두 상품은 같은 단위와 사용 조건으로 비교하세요.</p>
      <form onSubmit={calculate}>
        <label className="tool-unit">비교 단위<select value={unit} onChange={(e) => { setUnit(e.target.value); setResult(null); }}><option value="g">g (100g당)</option><option value="mL">mL (100mL당)</option><option value="개">개 (1개당)</option></select></label>
        <div className="tool-grid">
          {["A", "B"].map((name, product) => <fieldset key={name}><legend>상품 {name}</legend>
            {["실제 결제액 (원)", `총용량 (${unit})`, "실제로 쓸 비율 (%)"].map((label, field) => {
              const i = product * 3 + field;
              return <label key={field}>{label}<input aria-label={`상품 ${name} ${label}`} type="number" inputMode="decimal" required min={field === 0 ? 0 : 0.01} max={field === 2 ? 100 : 1000000000} step="any" value={values[i]} onChange={(e) => { setValues(values.map((v, j) => j === i ? e.target.value : v)); setResult(null); }} /></label>;
            })}
          </fieldset>)}
        </div>
        <button className="button button--primary" type="submit">사용량 기준으로 비교</button>
      </form>
      <div className="tool-result" role="status">{result ?? "본문 예시를 넣어두었습니다. 값을 바꾸거나 비교 버튼을 누르세요."}</div>
      <p className="tool-note">입력값은 서버로 보내거나 저장하지 않습니다. 품질이나 제품 간 대체 가능성은 계산에 포함하지 않습니다.</p>
    </section>
  );
}

export function SwitchingCalculator() {
  const [values, setValues] = useState(["45000", "30000", "8000", "80000", "12"]);
  const [result, setResult] = useState<string | null>(null);
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [current, next, extras, upfront, months] = values.map(Number);
    const cost = switchingCost(current, next, extras, upfront, months);
    if (!cost) { setResult("금액과 비교 기간을 확인해주세요."); return; }
    setResult(`월 순절감액은 ${money(cost.monthly)}원, ${months}개월 전체의 ${cost.total >= 0 ? "절감액" : "추가 비용"}은 ${money(Math.abs(cost.total))}원입니다. ${cost.breakEven === null ? "월 절감액이 없어서 전환 비용을 회수하는 시점을 계산할 수 없습니다." : cost.breakEven === 0 ? "전환 비용이 없어 첫 달부터 절감됩니다." : `전환 비용은 ${cost.breakEven}개월째 회수됩니다.`}`);
  }
  const labels = ["현재 월 납부액 (원)", "변경 후 월 기본요금 (원)", "월 할인 감소·대체 비용 (원)", "위약금·설치 등 일회성 비용 (원)", "비교 기간 (개월)"];
  return <section className="article-tool" aria-labelledby="switch-calculator-title">
    <p className="kicker">전환 비용 따져보기</p><h2 id="switch-calculator-title">고정비 변경 전 계산기</h2>
    <p>가격이 비교 기간 내내 일정하다는 가정입니다. 프로모션 종료, 세금, 중도 변경 등으로 요금이 달라지면 기간을 나눠 별도로 계산하세요.</p>
    <form onSubmit={calculate}><div className="tool-fields">{labels.map((label, i) => <label key={label}>{label}<input type="number" required inputMode="numeric" min={i === 4 ? 1 : 0} max={i === 4 ? 120 : 1000000000} step="1" value={values[i]} onChange={(e) => { setValues(values.map((v, j) => j === i ? e.target.value : v)); setResult(null); }} /></label>)}</div><button className="button button--primary" type="submit">전체 비용 계산</button></form>
    <div className="tool-result" role="status">{result ?? "본문의 월 7,000원 절감 예시를 넣어두었습니다."}</div>
    <p className="tool-note">입력값은 서버로 보내거나 저장하지 않습니다. 계약 변경이나 해지를 실행하는 기능은 없습니다.</p>
  </section>;
}

export function AnnualPlanCalculator() {
  const [values, setValues] = useState(["10900", "109000", "8"]);
  const [result, setResult] = useState<string | null>(null);
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [monthly, annual, months] = values.map(Number);
    const cost = annualPlanCost(monthly, annual, months);
    if (!cost) { setResult("월 요금, 연간 요금, 사용 개월 수(1~12)를 확인해주세요."); return; }
    const verdict = Math.abs(cost.difference) < 0.5 ? "두 방식의 비용이 같습니다." : cost.difference > 0 ? `연간 결제가 ${money(cost.difference)}원 저렴합니다.` : `월 결제가 ${money(-cost.difference)}원 저렴합니다.`;
    const usage = months === 12 ? "12개월 내내 쓰면" : `${months}개월만 쓰고 해지하면`;
    const breakEven = cost.breakEvenMonths > 12
      ? "연간 요금이 월 요금 12개월보다 비싸서 1년 안에는 연간 결제가 유리해지지 않습니다."
      : `연간 요금은 월 요금 12개월보다 ${money(cost.discountPercent)}% 저렴하고, ${money(cost.breakEvenMonths)}개월 이상 쓸 때부터 연간 결제가 손해가 아닙니다.`;
    setResult(`${usage} 월 결제 ${money(cost.monthlyTotal)}원, 연간 결제 ${money(cost.annualTotal)}원으로 ${verdict} ${breakEven}`);
  }
  const labels = ["월 결제 요금 (원)", "연간 결제 요금 (원)", "실제로 쓸 개월 수 (1~12)"];
  return <section className="article-tool" aria-labelledby="annual-calculator-title">
    <p className="kicker">내 구독에 적용하기</p><h2 id="annual-calculator-title">월 결제·연간 결제 손익분기 계산기</h2>
    <p>연간 결제는 중도 해지해도 환불이 없다고 가정합니다. 잔여 기간 환불이 있는 서비스라면 그 금액만큼 연간 결제가 유리해집니다.</p>
    <form onSubmit={calculate}><div className="tool-fields">{labels.map((label, i) => <label key={label}>{label}<input type="number" required inputMode="numeric" min={i === 2 ? 1 : i === 0 ? 1 : 0} max={i === 2 ? 12 : 100000000} step="1" value={values[i]} onChange={(e) => { setValues(values.map((v, j) => j === i ? e.target.value : v)); setResult(null); }} /></label>)}</div><button className="button button--primary" type="submit">두 방식 비교</button></form>
    <div className="tool-result" role="status">{result ?? "본문의 월 10,900원·연 109,000원, 8개월 사용 예시를 넣어두었습니다."}</div>
    <p className="tool-note">입력값은 서버로 보내거나 저장하지 않습니다. 첫 달 무료, 해외 결제 수수료, 기간 중 요금 변경은 포함하지 않습니다.</p>
  </section>;
}

export function OverseasCardCalculator() {
  const [values, setValues] = useState(["200", "1400", "1", "0.25", "5"]);
  const [result, setResult] = useState<string | null>(null);
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [amount, rate, brand, service, dcc] = values.map(Number);
    const cost = overseasCardCost(amount, rate, brand, service, dcc);
    if (!cost) { setResult("결제 금액·환율은 0보다 크게, 수수료율은 0~20% 사이로 입력해주세요."); return; }
    setResult(`현지 통화로 결제하면 약 ${money(Math.round(cost.local))}원, 원화로 결제하면 약 ${money(Math.round(cost.dcc))}원이 청구됩니다. 원화결제를 고르면 약 ${money(Math.round(cost.difference))}원을 더 냅니다. 수수료가 없다고 가정한 금액은 ${money(Math.round(cost.base))}원입니다.`);
  }
  const labels = ["결제 금액 (현지 통화)", "환율 (현지 통화 1단위당 원)", "국제브랜드 수수료 (%)", "카드사 해외서비스 수수료 (%)", "원화결제 추가 수수료 (%)"];
  return <section className="article-tool" aria-labelledby="overseas-card-calculator-title">
    <p className="kicker">결제 전에 따져보기</p><h2 id="overseas-card-calculator-title">현지 통화 결제와 원화결제 비교 계산기</h2>
    <p>수수료율은 내 카드의 상품설명서나 카드사 해외 이용 안내에서 확인해 넣으세요. 원화결제 추가 수수료는 가맹점마다 달라서 기본값은 금융감독원이 안내한 3~8% 범위의 중간값인 5%로 두었습니다.</p>
    <form onSubmit={calculate}><div className="tool-fields">{labels.map((label, i) => <label key={label}>{label}<input type="number" required inputMode="decimal" min={i < 2 ? 0.01 : 0} max={i < 2 ? 100000000 : 20} step="any" value={values[i]} onChange={(e) => { setValues(values.map((v, j) => j === i ? e.target.value : v)); setResult(null); }} /></label>)}</div><button className="button button--primary" type="submit">청구액 비교</button></form>
    <div className="tool-result" role="status">{result ?? "본문의 200달러, 환율 1,400원 예시를 넣어두었습니다."}</div>
    <p className="tool-note">입력값은 서버로 보내거나 저장하지 않습니다. 원화결제 때 한 번 더 붙는 환전 차이와 결제일·청구일 사이의 환율 변동은 포함하지 않으므로 실제 차이는 더 클 수 있습니다.</p>
  </section>;
}

const koreanDate = (value: string) => { const [y, m, d] = value.split("-").map(Number); return `${y}년 ${m}월 ${d}일`; };

export function PassportValidityChecker() {
  const [values, setValues] = useState(["2027-06-30", "2027-01-10", "2027-01-15"]);
  const [result, setResult] = useState<string | null>(null);
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [expiry, departure, returnDate] = values;
    const check = passportValidity(expiry, departure, returnDate);
    if (!check) { setResult("날짜를 모두 입력하고, 귀국일이 출발일보다 빠르지 않은지 확인해주세요."); return; }
    setResult(check.sufficient
      ? `귀국일 기준으로 6개월 뒤인 ${koreanDate(check.requiredUntil)}까지 여권이 유효합니다. 다만 방문국마다 요건이 다르니 해당 국가의 입국 요건도 확인하세요.`
      : `귀국일 기준 6개월(${koreanDate(check.requiredUntil)})보다 ${check.daysShort}일 먼저 만료됩니다. 6개월 이상을 요구하는 나라라면 재발급이 필요하며, ${check.applyBy < new Date().toLocaleDateString("sv-SE") ? `권장 신청일(${koreanDate(check.applyBy)})이 이미 지났으니 바로 신청하고 수령 가능일을 수령 기관에 확인하세요.` : `처리 기간과 여유를 고려해 ${koreanDate(check.applyBy)}까지는 신청하는 것을 권합니다.`}`);
  }
  const labels = ["여권 만료일", "출국일", "귀국일"];
  return <section className="article-tool" aria-labelledby="passport-checker-title">
    <p className="kicker">출발 전에 확인하기</p><h2 id="passport-checker-title">여권 유효기간 확인기</h2>
    <p>귀국일 기준으로 여권 유효기간이 6개월 이상 남는지 계산합니다. 남지 않는다면 출국 3주 전을 신청 권장일로 보여 줍니다. 국내 처리 기간(근무일 기준 통상 8일)에 성수기 지연과 수령 일정을 더한 여유입니다.</p>
    <form onSubmit={calculate}><div className="tool-fields">{labels.map((label, i) => <label key={label}>{label}<input type="date" required value={values[i]} onChange={(e) => { setValues(values.map((v, j) => j === i ? e.target.value : v)); setResult(null); }} /></label>)}</div><button className="button button--primary" type="submit">유효기간 확인</button></form>
    <div className="tool-result" role="status">{result ?? "본문 예시(만료일 2027년 6월 30일, 1월 10일 출국·15일 귀국)를 넣어두었습니다."}</div>
    <p className="tool-note">입력값은 서버로 보내거나 저장하지 않습니다. 국가별 입국 요건은 계산하지 않으므로 방문국 정보는 외교부 해외안전여행 등에서 따로 확인하세요.</p>
  </section>;
}

export function AirportParkingCalculator() {
  const [values, setValues] = useState(["100", "1000", "9000", "30000", "2", "17000"]);
  const [result, setResult] = useState<string | null>(null);
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [hours, hourly, dailyMax, road, travelers, fare] = values.map(Number);
    const cost = parkingVsTransit(hours, hourly, dailyMax, road, travelers, fare);
    if (!cost) { setResult("주차 시간은 0보다 크게, 인원은 1명 이상의 정수로, 금액은 0원 이상으로 입력해주세요."); return; }
    const verdict = cost.difference === 0 ? "두 방법의 비용이 같습니다." : cost.difference > 0 ? `자가용이 ${money(cost.difference)}원 저렴합니다.` : `대중교통이 ${money(-cost.difference)}원 저렴합니다.`;
    setResult(`주차 요금 약 ${money(cost.parking)}원에 왕복 유류비·통행료를 더하면 자가용은 약 ${money(cost.drive)}원, ${travelers}명이 대중교통으로 왕복하면 약 ${money(cost.transit)}원입니다. ${verdict}`);
  }
  const labels = ["주차할 시간 (시간)", "시간당 주차 요금 (원)", "하루 최대 주차 요금 (원)", "왕복 유류비·통행료 (원)", "함께 가는 인원 (명)", "1인 편도 대중교통 요금 (원)"];
  return <section className="article-tool" aria-labelledby="airport-parking-calculator-title">
    <p className="kicker">출발 전에 따져보기</p><h2 id="airport-parking-calculator-title">공항 주차와 대중교통 비교 계산기</h2>
    <p>기본값은 인천공항 장기주차장 소형차 요금(시간당 1,000원, 하루 최대 9,000원)입니다. 단기주차장은 시간당 2,400원, 하루 최대 24,000원으로 바꿔 넣으세요. 24시간마다 하루 최대 요금이 다시 적용된다고 가정합니다.</p>
    <form onSubmit={calculate}><div className="tool-fields">{labels.map((label, i) => <label key={label}>{label}<input type="number" required inputMode="decimal" min={i === 0 ? 0.1 : i === 4 ? 1 : 0} max={i === 0 ? 2000 : i === 4 ? 20 : 10000000} step={i === 0 ? "any" : "1"} value={values[i]} onChange={(e) => { setValues(values.map((v, j) => j === i ? e.target.value : v)); setResult(null); }} /></label>)}</div><button className="button button--primary" type="submit">비용 비교</button></form>
    <div className="tool-result" role="status">{result ?? "본문 예시(4박 5일 약 100시간, 2명)를 넣어두었습니다."}</div>
    <p className="tool-note">입력값은 서버로 보내거나 저장하지 않습니다. 경차·친환경차 감면, 예약 주차, 주차 대행 요금과 집에서 정류장까지 가는 비용은 포함하지 않습니다.</p>
  </section>;
}

export function ElectricityTierCalculator() {
  const [season, setSeason] = useState("other");
  const [values, setValues] = useState(["300", "120", "214.6", "307.3", "910", "1600", "7300"]);
  const [result, setResult] = useState<string | null>(null);
  const bounds: [number, number] = season === "summer" ? [300, 450] : [200, 400];
  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const [usage, r1, r2, r3, f1, f2, f3] = values.map(Number);
    const bill = tieredElectricity(usage, { bounds, energyRates: [r1, r2, r3], baseFees: [f1, f2, f3] });
    if (!bill) { setResult("사용량과 요금을 0 이상의 숫자로 입력해주세요."); return; }
    const next = bill.toNextTier === null ? "이미 가장 높은 3구간입니다." : bill.toNextTier === 0 ? `지금 사용량이 ${bill.tier}구간의 끝입니다. 1kWh만 더 써도 ${bill.tier + 1}구간 기본요금이 적용됩니다.` : `${bill.tier}구간 상한까지 ${money(bill.toNextTier)}kWh 남았고, 그보다 더 쓰면 ${bill.tier + 1}구간 기본요금이 적용됩니다.`;
    setResult(`${usage}kWh는 ${bill.tier}구간입니다. 전력량요금 약 ${money(Math.round(bill.energy))}원과 기본요금 ${money(bill.baseFee)}원을 합하면 약 ${money(Math.round(bill.total))}원입니다. ${next}`);
  }
  const labels = ["한 달 사용량 (kWh)", "1구간 단가 (원/kWh)", "2구간 단가 (원/kWh)", "3구간 단가 (원/kWh)", "1구간 기본요금 (원)", "2구간 기본요금 (원)", "3구간 기본요금 (원)"];
  return <section className="article-tool" aria-labelledby="electricity-calculator-title">
    <p className="kicker">내 고지서로 따져보기</p><h2 id="electricity-calculator-title">주택용 전기 누진 구간 계산기</h2>
    <p>기본값은 한전 전기공급약관 별표(2025년 1월 1일 적용)의 주택용 저압 요금입니다. 최신 단가는 한전 요금표에서 확인해 바꿔 넣으세요. 기후환경요금, 연료비조정요금, 부가가치세, 전력산업기반기금은 포함하지 않습니다.</p>
    <form onSubmit={calculate}>
      <label className="tool-unit">계절<select value={season} onChange={(e) => { setSeason(e.target.value); setResult(null); }}><option value="other">기타 계절 (200·400kWh 기준)</option><option value="summer">하계 7~8월 (300·450kWh 기준)</option></select></label>
      <div className="tool-fields">{labels.map((label, i) => <label key={label}>{label}<input type="number" required inputMode="decimal" min={0} max={i === 0 ? 100000 : 1000000} step="any" value={values[i]} onChange={(e) => { setValues(values.map((v, j) => j === i ? e.target.value : v)); setResult(null); }} /></label>)}</div>
      <button className="button button--primary" type="submit">요금 계산</button>
    </form>
    <div className="tool-result" role="status">{result ?? "본문 예시(기타 계절 300kWh)를 넣어두었습니다."}</div>
    <p className="tool-note">입력값은 서버로 보내거나 저장하지 않습니다. 실제 청구액은 다른 요금 항목과 할인, 검침 기간에 따라 달라집니다.</p>
  </section>;
}

export function ArticleChecklist({ items, slug }: { items: string[]; slug: string }) {
  const [checked, setChecked] = useState<string[]>([]);
  return <section className="checklist interactive-checklist" aria-labelledby="checklist-title">
    <p className="kicker">마치기 전에</p><h2 id="checklist-title">내 상황에 적용해 보기</h2>
    <p>확인한 항목을 표시하세요. 체크 상태는 새로고침하면 초기화됩니다.</p>
    <ul>{items.map((item) => <li key={item}><label><input type="checkbox" checked={checked.includes(item)} onChange={(e) => setChecked(e.target.checked ? [...checked, item] : checked.filter((value) => value !== item))} /><span>{item}</span></label></li>)}</ul>
    <p role="status">{checked.length} / {items.length}개 확인</p>
    <a className="text-link" href={`/worksheets/${slug}.txt`} download>빈 기록표 내려받기 (.txt) <span aria-hidden="true">↓</span></a>
  </section>;
}
