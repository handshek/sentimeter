"use client";

// Gallery: all Sentimeter widgets on one page.
//   ?only=<id>        render a single widget (used for capture and checks)
//   ?w=288            put each widget in a 288px-wide container (default: min(100%, 480px))
//   ?overlay=large|tight|rtl   18px / 13px root font size, or dir="rtl" with Arabic copy
import * as React from "react";
import ErrorPage from "@/app/error";
import { AfterTaskRating } from "@/components/sentimeter/blocks/after-task-rating";
import { CancelFlowSurvey } from "@/components/sentimeter/blocks/cancel-flow-survey";
import { FeedbackForm } from "@/components/sentimeter/blocks/feedback-form";
import { FloatingFeedback } from "@/components/sentimeter/blocks/floating-feedback";
import { ReportProblem } from "@/components/sentimeter/blocks/report-problem";
import { ResponseFeedback } from "@/components/sentimeter/blocks/response-feedback";
import { SelectionFeedback } from "@/components/sentimeter/blocks/selection-feedback";
import {
  ToastFeedback,
  reportProblem,
} from "@/components/sentimeter/blocks/toast-feedback";
import { WasThisHelpful } from "@/components/sentimeter/blocks/was-this-helpful";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Feedback,
  FeedbackCancel,
  FeedbackChoice,
  FeedbackChoices,
  FeedbackDescription,
  FeedbackError,
  FeedbackFaces,
  FeedbackFooter,
  FeedbackNote,
  FeedbackOption,
  FeedbackOptions,
  FeedbackScale,
  FeedbackSend,
  FeedbackStars,
  FeedbackThanks,
  FeedbackThumbs,
  FeedbackTitle,
} from "@/components/ui/feedback";
import {
  Survey,
  SurveyFooter,
  SurveyStep,
  SurveyThanks,
} from "@/components/ui/survey";

export default function Gallery() {
  const [cfg, setCfg] = React.useState<{
    only: string | null;
    w: string | null;
    overlay: string | null;
  } | null>(null);
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const overlay = q.get("overlay");
    const root = document.documentElement;
    if (overlay === "large") root.style.fontSize = "18px";
    if (overlay === "tight") root.style.fontSize = "13px";
    if (overlay === "rtl") {
      root.dir = "rtl";
      root.lang = "ar";
    }
    setCfg({ only: q.get("only"), w: q.get("w"), overlay });
  }, []);
  if (!cfg) return null;
  const ar = cfg.overlay === "rtl";
  const t = (en: string, a: string) => (ar ? a : en);
  const ph = t("Tell us more (optional)", "أخبرنا المزيد (اختياري)");

  const widgets: { id: string; name: string; node: React.ReactNode }[] = [
    {
      id: "emoji-feedback",
      name: "Emoji Feedback",
      node: (
        <Feedback>
          <FeedbackTitle>
            {t("How was this page?", "كيف كانت هذه الصفحة؟")}
          </FeedbackTitle>
          <FeedbackFaces />
          <FeedbackNote placeholder={ph} />
          <FeedbackError />
          <FeedbackFooter>
            <FeedbackCancel />
            <FeedbackSend />
          </FeedbackFooter>
          <FeedbackThanks />
        </Feedback>
      ),
    },
    {
      id: "emoji-inline",
      name: "Emoji Feedback (inline variant, extra)",
      node: (
        <Feedback variant="inline">
          <FeedbackTitle>
            {t("Was this helpful?", "هل كان هذا مفيدًا؟")}
          </FeedbackTitle>
          <FeedbackFaces />
          <FeedbackNote placeholder={ph} />
          <FeedbackError />
          <FeedbackFooter>
            <FeedbackCancel />
            <FeedbackSend />
          </FeedbackFooter>
          <FeedbackThanks />
        </Feedback>
      ),
    },
    {
      id: "like-dislike",
      name: "Like / Dislike",
      node: (
        <Feedback>
          <FeedbackTitle>
            {t("Was this helpful?", "هل كان هذا مفيدًا؟")}
          </FeedbackTitle>
          <FeedbackThumbs />
          <FeedbackNote placeholder={ph} />
          <FeedbackError />
          <FeedbackFooter>
            <FeedbackCancel />
            <FeedbackSend />
          </FeedbackFooter>
          <FeedbackThanks />
        </Feedback>
      ),
    },
    {
      id: "star-rating",
      name: "Star Rating",
      node: (
        <Feedback>
          <FeedbackTitle>
            {t("Rate this answer", "قيّم هذه الإجابة")}
          </FeedbackTitle>
          <FeedbackStars />
          <FeedbackNote placeholder={ph} />
          <FeedbackError />
          <FeedbackFooter>
            <FeedbackCancel />
            <FeedbackSend />
          </FeedbackFooter>
          <FeedbackThanks />
        </Feedback>
      ),
    },
    {
      id: "nps",
      name: "NPS",
      node: (
        <Feedback>
          <FeedbackTitle>
            {t(
              "How likely are you to recommend us?",
              "ما مدى احتمال أن توصي بنا لصديق؟",
            )}
          </FeedbackTitle>
          <FeedbackScale />
          <FeedbackNote
            placeholder={([choice]) =>
              Number(choice?.value) >= 9
                ? t("What do you love most?", "ما الذي تحبه أكثر؟")
                : t("What would make it a 10?", "ما الذي سيجعلها 10؟")
            }
          />
          <FeedbackError />
          <FeedbackFooter>
            <FeedbackCancel />
            <FeedbackSend />
          </FeedbackFooter>
          <FeedbackThanks />
        </Feedback>
      ),
    },
    {
      id: "survey",
      name: "Survey",
      node: (
        <Survey>
          <SurveyStep>
            <FeedbackTitle>
              {t(
                "How was setting up your first project?",
                "كيف كان إعداد مشروعك الأول؟",
              )}
            </FeedbackTitle>
            <FeedbackFaces />
          </SurveyStep>
          <SurveyStep>
            <FeedbackTitle>
              {t(
                "How likely are you to recommend Acme?",
                "ما مدى احتمال أن توصي بـ Acme؟",
              )}
            </FeedbackTitle>
            <FeedbackScale />
          </SurveyStep>
          <SurveyStep>
            <FeedbackTitle>
              {t("Which parts do you use?", "ما الأجزاء التي تستخدمها؟")}
            </FeedbackTitle>
            <FeedbackDescription>
              {t("Pick all that apply.", "اختر كل ما ينطبق.")}
            </FeedbackDescription>
            <FeedbackOptions multiple>
              <FeedbackOption value="dashboard">
                {t("Dashboard", "لوحة التحكم")}
              </FeedbackOption>
              <FeedbackOption value="reports">
                {t("Reports", "التقارير")}
              </FeedbackOption>
              <FeedbackOption value="exports">
                {t("Exports", "التصدير")}
              </FeedbackOption>
              <FeedbackOption value="api">API</FeedbackOption>
            </FeedbackOptions>
          </SurveyStep>
          <SurveyStep optional>
            <FeedbackTitle>
              {t("Anything else on your mind?", "هل هناك شيء آخر؟")}
            </FeedbackTitle>
            <FeedbackDescription>
              {t("Optional.", "اختياري.")}
            </FeedbackDescription>
            <FeedbackChoices>
              <FeedbackChoice value="bug" label={t("Bug", "خطأ")}>
                {t("Bug", "خطأ")}
              </FeedbackChoice>
              <FeedbackChoice value="idea" label={t("Idea", "فكرة")}>
                {t("Idea", "فكرة")}
              </FeedbackChoice>
              <FeedbackChoice value="other" label={t("Other", "أخرى")}>
                {t("Other", "أخرى")}
              </FeedbackChoice>
            </FeedbackChoices>
            <FeedbackNote when="always" placeholder={ph} />
          </SurveyStep>
          <SurveyFooter />
          <SurveyThanks />
        </Survey>
      ),
    },
    {
      id: "feedback-form",
      name: "Feedback Form",
      node: (
        <FeedbackForm
          title={t(undefined as never, "أرسل ملاحظاتك")}
          placeholder={ar ? ph : undefined}
        />
      ),
    },
    {
      id: "response-feedback",
      name: "Response Feedback",
      node: (
        <ResponseFeedback
          question={ar ? "هل كانت هذه الإجابة مفيدة؟" : undefined}
          reasons={
            ar ? ["إجابة خاطئة", "قديمة", "ينقصها مصدر", "أخرى"] : undefined
          }
        />
      ),
    },
    {
      id: "toast-feedback",
      name: "Toast Feedback",
      node: (
        <>
          <ToastFeedback message={ar ? "شيء لا يعمل؟" : undefined} />
          <Button
            type="button"
            variant="outline"
            onClick={() => reportProblem(new Error("Request failed"))}
          >
            {t("Simulate a failed request", "محاكاة طلب فاشل")}
          </Button>
        </>
      ),
    },
    {
      id: "selection-feedback",
      name: "Selection Feedback",
      node: (
        <SelectionFeedback
          editLabel={ar ? "اقترح تعديلًا" : undefined}
          reportLabel={ar ? "إبلاغ" : undefined}
        >
          <p data-testid="sel-text" className="text-sm">
            {t(
              "Each widget installs as source you own. It inherits your theme and saves through your own submit handler.",
              "يُثبَّت كل ويدجت كشيفرة مصدرية تملكها. يرث سمتك ويحفظ عبر معالج الإرسال الخاص بك.",
            )}
          </p>
        </SelectionFeedback>
      ),
    },
    {
      id: "floating-feedback",
      name: "Floating feedback button",
      node: <FloatingFeedback label={ar ? "ملاحظات" : undefined} />,
    },
    {
      id: "report-problem",
      name: "Report a problem",
      node: <ReportProblem label={ar ? "أبلغ عن مشكلة" : undefined} />,
    },
    {
      id: "error-feedback",
      name: "Error page",
      node: (
        <ErrorPage
          error={Object.assign(new Error("boom"), { digest: "abc123" })}
          reset={() => {}}
        />
      ),
    },
    {
      id: "was-this-helpful",
      name: "Was this helpful?",
      node: <WasThisHelpful question={ar ? "هل كان هذا مفيدًا؟" : undefined} />,
    },
    {
      id: "after-task-rating",
      name: "After-task rating",
      node: (
        <AfterTaskRating
          done={ar ? "تم الطلب" : undefined}
          question={ar ? "كيف كان الدفع؟" : undefined}
        />
      ),
    },
    {
      id: "cancel-flow-survey",
      name: "Cancel-flow survey",
      node: (
        <CancelFlowSurvey
          cancelPlan={async () => {}}
          endsOn={ar ? "١ يناير ٢٠٢٧" : "Jan 1, 2027"}
          planName={ar ? "برو" : "Pro"}
        />
      ),
    },
  ];
  const shown = cfg.only ? widgets.filter((w) => w.id === cfg.only) : widgets;
  const width = cfg.w ? `${cfg.w}px` : "min(100%, 480px)";
  return (
    <main data-gallery-root className="mx-auto w-full max-w-[1100px] p-4">
      {shown.map((w) => (
        <section key={w.id} data-widget={w.id} className="mb-8">
          <h2 className="mb-2 text-xs font-medium text-muted-foreground">
            {w.name}
          </h2>
          <div data-cell style={{ width, maxWidth: "100%" }}>
            {w.node}
          </div>
        </section>
      ))}
      <div className="mt-6 flex items-start gap-2 text-xs text-muted-foreground">
        <span>Host reference:</span>
        <Button data-ref="button" variant="outline" size="sm">
          Host button
        </Button>
        <Textarea
          data-ref="textarea"
          className="h-9 min-h-0 w-40"
          placeholder="Host field"
        />
      </div>
    </main>
  );
}
