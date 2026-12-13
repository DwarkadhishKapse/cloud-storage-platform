import { useEffect, useRef, useState } from "react";
import { analyzePdfFile, getPdfAnalysisOptions } from "../services/file.service";

const AnalysisList = ({ title, items, language }) => (
  items.length > 0 && (
    <section className="space-y-2">
      <h4 className="font-semibold text-slate-900">{title}</h4>
      <ul className="list-disc space-y-2 pl-5 text-slate-700">
        {items.map((item, index) => <li key={index} lang={language} dir="auto">{item}</li>)}
      </ul>
    </section>
  )
);

const PdfAnalysisPanel = ({ file }) => {
  const [options, setOptions] = useState(null);
  const [optionsError, setOptionsError] = useState("");
  const [language, setLanguage] = useState("en");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const analysisRequest = useRef(null);

  useEffect(() => {
    const request = new AbortController();
    getPdfAnalysisOptions(request.signal)
      .then(setOptions)
      .catch(() => {
        if (!request.signal.aborted) setOptionsError("Could not load PDF analysis. Reopen the preview to try again.");
      });
    return () => {
      request.abort();
      analysisRequest.current?.abort();
    };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (analysisRequest.current) return;
    const request = new AbortController();
    analysisRequest.current = request;
    setError("");
    setPending(true);
    setResult(null);
    try {
      const response = await analyzePdfFile(file.id, language, request.signal);
      if (!request.signal.aborted) setResult(response);
    } catch (requestError) {
      if (!request.signal.aborted) {
        setError(requestError.response?.data?.message || "Could not analyze the PDF. Try again.");
      }
    } finally {
      analysisRequest.current = null;
      if (!request.signal.aborted) setPending(false);
    }
  };

  const exceedsLimit = options && file.size > options.maxMegabytes * 1024 * 1024;
  const analysis = result?.analysis;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-8">
      <section className="space-y-4">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">PDF analyzer</h3>
          <p className="mt-1 text-sm text-slate-600">Get an overview, key points, and a detailed explanation in your chosen language.</p>
        </div>

        {optionsError && <p role="alert" className="text-sm text-red-700">{optionsError}</p>}
        {!options && !optionsError && <p role="status" className="text-sm text-slate-600">Loading analyzer…</p>}
        {options && !options.enabled && <p role="status" className="text-sm text-slate-600">PDF analysis is unavailable on this server.</p>}
        {options?.enabled && exceedsLimit && (
          <p role="alert" className="text-sm text-red-700">PDFs must be {options.maxMegabytes} MB or smaller to analyze.</p>
        )}

        {options?.enabled && !exceedsLimit && (
          <form onSubmit={submit} className="space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <label className="block text-sm font-medium text-slate-800">
                Explanation language
                <select value={language} disabled={pending} onChange={(event) => setLanguage(event.target.value)}
                  className="mt-1 block min-w-44 rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900">
                  {options.languages.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
                </select>
              </label>
              <button type="submit" disabled={pending}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
                {pending ? "Analyzing…" : "Analyze PDF"}
              </button>
            </div>
            <p className="text-sm text-slate-500">Selecting Analyze PDF sends this document to Google Gemini to generate the explanation.</p>
          </form>
        )}
      </section>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {pending && <p role="status" className="text-sm text-slate-700">Reading the PDF and preparing your explanation…</p>}

      {analysis && (
        <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 leading-relaxed sm:p-6">
          <section className="space-y-2">
            <h4 className="font-semibold text-slate-900">Overview</h4>
            <p className="whitespace-pre-line text-slate-700" lang={result.language} dir="auto">{analysis.overview}</p>
          </section>
          <AnalysisList title="Key points" items={analysis.keyPoints} language={result.language} />
          {analysis.sections.length > 0 && (
            <section className="space-y-4">
              <h4 className="font-semibold text-slate-900">Detailed explanation</h4>
              {analysis.sections.map((section, index) => (
                <div key={index} className="space-y-1 border-l-2 border-emerald-300 pl-3">
                  <h5 className="font-semibold text-slate-900" lang={result.language} dir="auto">{section.heading}</h5>
                  {section.pages.length > 0 && <p className="text-xs text-slate-500">Pages {section.pages.join(", ")}</p>}
                  <p className="whitespace-pre-line text-slate-700" lang={result.language} dir="auto">{section.explanation}</p>
                </div>
              ))}
            </section>
          )}
          <AnalysisList title="Glossary" items={analysis.glossary} language={result.language} />
          <AnalysisList title="Limitations" items={analysis.limitations} language={result.language} />
        </article>
      )}
    </div>
  );
};

export default PdfAnalysisPanel;
