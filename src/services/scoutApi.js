
// Mock API response for UI testing
export const askScout = async ({ message }) => {
  try {
    // Temporary mock response
    await new Promise((resolve) => setTimeout(resolve, 1200));

    return {
      answer: `Thanks for your question: ${message}. This is a demo response from Scout. The AI API will be connected later.`,
      sources: [
        {
          title: "Saved searches",
          url: "#",
        },
        {
          title: "Alerts & notifications",
          url: "#",
        },
      ],
      relatedQuestions: [
        "How do I create a saved search?",
        "Can I get email alerts?",
      ],
    };

  } catch (error) {
    console.error("Scout API Error:", error);
    throw error;
  }
};
