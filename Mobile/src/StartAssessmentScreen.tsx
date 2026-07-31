import React, { useState } from "react";
import { View, Alert, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import { Page, UserProfile } from "./types";
import { fetchAssessmentsTemplate, submitAssessment, ApiQuestion } from "./api";

// Import modular sub-views
import AssessmentSelectionView from "./AssessmentSelectionView";
import AssessmentActiveQuizView from "./AssessmentActiveQuizView";
import AssessmentResultsView from "./AssessmentResultsView";

interface StartAssessmentScreenProps {
  user: UserProfile;
  assessmentTitle: "PSS-10" | "DASS-21";
  onOpenMenu: () => void;
  onNavigate: (page: Page) => void;
  onBack: () => void;
  onAssessmentComplete: () => void;
}

export default function StartAssessmentScreen({
  user,
  assessmentTitle,
  onOpenMenu,
  onNavigate,
  onBack,
  onAssessmentComplete,
}: StartAssessmentScreenProps) {
  const [flowStep, setFlowStep] = useState<"selection" | "quiz" | "results">("selection");
  const [selectedTitle, setSelectedTitle] = useState<"PSS-10" | "DASS-21">(assessmentTitle);

  const [loading, setLoading] = useState<boolean>(false);
  const [templateId, setTemplateId] = useState<string>("");
  const [questions, setQuestions] = useState<ApiQuestion[]>([]);
  const [step, setStep] = useState<number>(0);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finalResult, setFinalResult] = useState<any>(null);

  // Fetch questionnaire template when selected manually
  const handleSelectTemplate = async (title: "PSS-10" | "DASS-21") => {
    setSelectedTitle(title);
    setLoading(true);
    setStep(0);
    setAnswers({});
    setFinalResult(null);

    try {
      const data = await fetchAssessmentsTemplate(title);
      setTemplateId(data.id);

      const sortedQuestions = (data.questions || []).sort(
        (a, b) => a.order - b.order
      );
      setQuestions(sortedQuestions);
      setFlowStep("quiz");
    } catch (err: any) {
      Alert.alert("Sync Failure", err.message || "Failed to retrieve the question structure.");
      setFlowStep("selection");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = async (scoreValue: number) => {
    const currentQuestion = questions[step];
    if (!currentQuestion) return;

    const questionId = currentQuestion.id;
    const updatedAnswers = {
      ...answers,
      [questionId]: scoreValue,
    };
    setAnswers(updatedAnswers);

    if (step === questions.length - 1) {
      setLoading(true);
      try {
        const responseData = await submitAssessment(templateId, updatedAnswers);
        setFinalResult(responseData);
        onAssessmentComplete();
        setFlowStep("results");
      } catch (err: any) {
        Alert.alert("Submission Failure", err.message || "Could not save your responses.");
      } finally {
        setLoading(false);
      }
    } else {
      setStep((s) => s + 1);
    }
  };

  if (loading) {
    return (
      <SafeAreaView
        edges={["top", "bottom"]}
        className="flex-1 bg-slate-100 dark:bg-slate-900"
      >
        <AppHeader
          userName={user.name}
          onMenuPress={onOpenMenu}
          onAvatarPress={() => onNavigate("profile")}
        />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#0ea5e9" />
        </View>
      </SafeAreaView>
    );
  }

  const progress = questions.length > 0 ? ((step + 1) / questions.length) * 100 : 0;

  const responseOptions =
    selectedTitle === "DASS-21"
      ? [
          { label: "Did not apply to me at all", score: 0 },
          { label: "Applied to me to some degree", score: 1 },
          { label: "Applied to me to a considerable degree", score: 2 },
          { label: "Applied to me very much", score: 3 },
        ]
      : [
          { label: "Never", score: 0 },
          { label: "Almost Never", score: 1 },
          { label: "Sometimes", score: 2 },
          { label: "Fairly Often", score: 3 },
          { label: "Very Often", score: 4 },
        ];

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      className="flex-1 bg-slate-100 dark:bg-slate-900"
    >
      <AppHeader
        userName={user.name}
        onMenuPress={onOpenMenu}
        onAvatarPress={() => onNavigate("profile")}
      />

      <ScrollView
        className="px-6 flex-1"
        contentContainerStyle={{ paddingBottom: 48, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {flowStep === "selection" && (
          <AssessmentSelectionView
            onSelect={handleSelectTemplate}
            onBack={onBack}
          />
        )}

        {flowStep === "quiz" && (
          <AssessmentActiveQuizView
            selectedTitle={selectedTitle}
            step={step}
            totalQuestions={questions.length}
            currentQuestion={questions[step]}
            progress={progress}
            responseOptions={responseOptions}
            onSelectAnswer={handleSelectAnswer}
            onCancel={() => setFlowStep("selection")}
          />
        )}

        {flowStep === "results" && finalResult && (
          <AssessmentResultsView
            selectedTitle={selectedTitle}
            finalResult={finalResult}
            onNavigate={onNavigate}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}