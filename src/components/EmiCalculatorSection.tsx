import { useMemo, useState } from 'react';
import { Calculator, MessageCircle } from 'lucide-react';
import {
  BROKER_PHONE_RAW,
  buildWhatsAppUrl,
  formatExactINR,
  formatIndianPrice,
} from '../lib/security';

const BANK_PRESETS = [
  { label: 'SBI Benchmark · 8.5%', rate: 8.5 },
  { label: 'HDFC Standard · 8.75%', rate: 8.75 },
  { label: 'ICICI Prime · 8.9%', rate: 8.9 },
];

export function EmiCalculatorSection() {
  const [loanAmount, setLoanAmount] = useState<number>(7_500_000); // ₹75 Lakhs
  const [interestRate, setInterestRate] = useState<number>(8.6); // 8.6%
  const [tenureYears, setTenureYears] = useState<number>(20); // 20 Years

  const { monthlyEmi, totalInterest, totalPayable, principalPct, interestPct } = useMemo(() => {
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;

    if (monthlyRate <= 0 || months <= 0) {
      return {
        monthlyEmi: loanAmount / Math.max(1, months),
        totalInterest: 0,
        totalPayable: loanAmount,
        principalPct: 100,
        interestPct: 0,
      };
    }

    const compound = Math.pow(1 + monthlyRate, months);
    const emi = (loanAmount * monthlyRate * compound) / (compound - 1);
    const payable = emi * months;
    const interest = payable - loanAmount;
    const pPct = Math.round((loanAmount / payable) * 100);
    const iPct = 100 - pPct;

    return {
      monthlyEmi: emi,
      totalInterest: interest,
      totalPayable: payable,
      principalPct: pPct,
      interestPct: iPct,
    };
  }, [loanAmount, interestRate, tenureYears]);

  const loanConsultationHref = buildWhatsAppUrl(
    BROKER_PHONE_RAW,
    `Hi Aaditya, I checked the Home Loan EMI Calculator for a ${formatIndianPrice(
      loanAmount,
      'sale'
    )} loan at ${interestRate}% for ${tenureYears} years (Est. EMI: ${formatExactINR(
      monthlyEmi
    )}/mo). Could you help me with verified properties and bank loan assistance?`
  );

  const amountFillPct = ((loanAmount - 500_000) / (50_000_000 - 500_000)) * 100;
  const rateFillPct = ((interestRate - 7) / (14 - 7)) * 100;
  const tenureFillPct = ((tenureYears - 1) / (30 - 1)) * 100;

  return (
    <section id="emi-calculator" className="py-16 sm:py-24 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#D97706] tracking-wide mb-2">
            Indian Home Loan Planner
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            Home Loan EMI Calculator
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Estimate monthly repayments in Indian Rupees from ₹5 Lakhs to ₹5 Crore before shortlisting
            your property.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Panel: Precision Sliders */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between space-y-8">
            {/* Loan Amount Slider */}
            <div>
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <label
                  htmlFor="emi-loan-amount"
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  Loan Amount
                </label>
                <span className="font-display text-xl font-extrabold text-[#0F172A] tabular-nums">
                  {formatIndianPrice(loanAmount, 'sale')}
                </span>
              </div>
              <input
                id="emi-loan-amount"
                type="range"
                min={500_000}
                max={50_000_000}
                step={500_000}
                value={loanAmount}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #0F172A 0%, #0F172A ${amountFillPct}%, #E2E8F0 ${amountFillPct}%, #E2E8F0 100%)`,
                }}
                className="w-full emi-slider"
              />
              <div className="flex justify-between text-xs text-slate-500 mt-2 tabular-nums">
                <span>₹5 Lakhs</span>
                <span>₹1 Cr</span>
                <span>₹2.5 Cr</span>
                <span>₹5 Cr</span>
              </div>
            </div>

            {/* Interest Rate Slider */}
            <div>
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <label
                  htmlFor="emi-interest-rate"
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  Interest Rate (p.a.)
                </label>
                <span className="font-display text-xl font-extrabold text-[#0F172A] tabular-nums">
                  {interestRate.toFixed(1)}%
                </span>
              </div>
              <input
                id="emi-interest-rate"
                type="range"
                min={7}
                max={14}
                step={0.1}
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #D97706 0%, #D97706 ${rateFillPct}%, #E2E8F0 ${rateFillPct}%, #E2E8F0 100%)`,
                }}
                className="w-full emi-slider"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                <span className="text-xs text-slate-500 tabular-nums">7.0% – 14.0%</span>
                <div className="flex flex-wrap items-center gap-2">
                  {BANK_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setInterestRate(preset.rate)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        Math.abs(interestRate - preset.rate) < 0.05
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Loan Tenure Slider */}
            <div>
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <label
                  htmlFor="emi-tenure-years"
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  Loan Tenure
                </label>
                <span className="font-display text-xl font-extrabold text-[#0F172A] tabular-nums">
                  {tenureYears} {tenureYears === 1 ? 'Year' : 'Years'}
                </span>
              </div>
              <input
                id="emi-tenure-years"
                type="range"
                min={1}
                max={30}
                step={1}
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #059669 0%, #059669 ${tenureFillPct}%, #E2E8F0 ${tenureFillPct}%, #E2E8F0 100%)`,
                }}
                className="w-full emi-slider"
              />
              <div className="flex justify-between text-xs text-slate-500 mt-2 tabular-nums">
                <span>1 Yr</span>
                <span>10 Yrs</span>
                <span>20 Yrs</span>
                <span>30 Yrs</span>
              </div>
            </div>
          </div>

          {/* Right Panel: Deep Royal Navy Live Breakdown Card */}
          <div className="lg:col-span-5 bg-[#0F172A] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F59E0B] tracking-wide">
                <Calculator className="w-4 h-4" aria-hidden="true" />
                <span>Estimated Monthly Repayment</span>
              </div>

              <div className="mt-3 pb-6 border-b border-white/10">
                <p className="font-display text-4xl sm:text-5xl font-extrabold text-white tabular-nums tracking-tight">
                  {formatExactINR(monthlyEmi)}
                </p>
                <p className="text-xs text-slate-300 mt-1.5 tabular-nums">
                  per month for {tenureYears * 12} monthly installments
                </p>
              </div>

              {/* Principal vs Interest Visual Breakdown Bar */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs font-medium text-slate-300 mb-2 tabular-nums">
                  <span>Principal ({principalPct}%)</span>
                  <span>Interest ({interestPct}%)</span>
                </div>
                <div
                  className="h-3.5 w-full rounded-full overflow-hidden flex bg-white/10"
                  role="img"
                  aria-label={`Principal ${principalPct} percent, Total Interest ${interestPct} percent`}
                >
                  <div
                    className="h-full bg-[#059669] transition-all duration-300"
                    style={{ width: `${principalPct}%` }}
                  />
                  <div
                    className="h-full bg-[#D97706] transition-all duration-300"
                    style={{ width: `${interestPct}%` }}
                  />
                </div>
              </div>

              {/* Financial Figures Table */}
              <dl className="mt-6 space-y-3.5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#059669]" aria-hidden="true" />
                    <span>Principal Loan Amount</span>
                  </dt>
                  <dd className="font-semibold text-white tabular-nums">
                    {formatExactINR(loanAmount)}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" aria-hidden="true" />
                    <span>Total Interest Payable</span>
                  </dt>
                  <dd className="font-semibold text-white tabular-nums">
                    {formatExactINR(totalInterest)}
                  </dd>
                </div>

                <div className="flex items-center justify-between pt-3.5 border-t border-white/10">
                  <dt className="font-semibold text-slate-200">Total Amount Payable</dt>
                  <dd className="font-display text-lg font-extrabold text-[#F59E0B] tabular-nums">
                    {formatExactINR(totalPayable)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-8 pt-4 border-t border-white/10">
              <a
                href={loanConsultationHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Get Home Loan Assistance from Aaditya</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
