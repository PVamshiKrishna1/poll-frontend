import apiClient from "./services";

export default {
    async getUserProfile() {
        try {
            const response = await apiClient.get("/users/profile");
            return response.data;
        } catch (error) {
            console.error("Error fetching user profile:", error.response?.data?.message || error.message);
            throw error;
        }
    },

    async getCompletedQuizzes() {
        try {
            const token = localStorage.getItem("authToken");
            if (!token) throw new Error("Authentication token not found.");

            // Get user info to get their email
            const userInfo = JSON.parse(localStorage.getItem("user") || "{}");
            if (!userInfo.email) {
                throw new Error("User email not found in local storage");
            }

            // Use the new endpoint specifically for completed quizzes
            const response = await apiClient.get(`/user/completed-quizzes/${userInfo.email}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // Process the quizzes to include score information
            const completedQuizzes = [];

            for (let quiz of response.data) {
                try {
                    // Get the results to calculate score
                    const resultsResponse = await apiClient.get(`/polls/${quiz.id}/results`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });

                    let correctAnswers = 0;
                    let totalQuestions = quiz.questions ? quiz.questions.length : 0;
                    let percentage = 0;

                    if (resultsResponse.data && resultsResponse.data.userScores) {
                        // Find current user's score in the results
                        const currentUserScore = resultsResponse.data.userScores.find(
                            userScore => userScore.userEmail === userInfo.email
                        );

                        if (currentUserScore) {
                            correctAnswers = currentUserScore.score || 0;
                            totalQuestions = currentUserScore.totalQuestions || totalQuestions;
                            percentage = currentUserScore.percentage || 0;
                        }
                    }

                    // Add to completed quizzes
                    completedQuizzes.push({
                        id: quiz.id,
                        title: quiz.title || quiz.name,
                        completedAt: quiz.updatedAt || quiz.createdAt,
                        totalQuestions: totalQuestions,
                        correctAnswers: correctAnswers,
                        score: percentage
                    });
                } catch (error) {
                    console.warn(`Error processing quiz ${quiz.id}:`, error.message);
                    // Still add the quiz even if we can't get the score
                    completedQuizzes.push({
                        id: quiz.id,
                        title: quiz.title || quiz.name,
                        completedAt: quiz.updatedAt || quiz.createdAt,
                        totalQuestions: quiz.questions ? quiz.questions.length : 0,
                        correctAnswers: null,
                        score: null
                    });
                }
            }

            // Sort by completion date (most recent first)
            return completedQuizzes.sort((a, b) =>
                new Date(b.completedAt) - new Date(a.completedAt)
            );
        } catch (error) {
            console.error("Error fetching completed quizzes:", error.response?.data?.message || error.message);
            throw error;
        }
    },

    async getQuizDetails(quizId) {
        try {
            const token = localStorage.getItem("authToken");
            if (!token) throw new Error("Authentication token not found.");

            // Get user info to find their results
            const userInfo = JSON.parse(localStorage.getItem("user") || "{}");

            // Get poll details and results using existing endpoints
            const [pollResponse, resultsResponse, responsesResponse] = await Promise.all([
                apiClient.get(`/polls/${quizId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                apiClient.get(`/polls/${quizId}/results`, {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                apiClient.get(`/polls/${quizId}/user-responses`, {
                    headers: { Authorization: `Bearer ${token}` },
                    params: { email: userInfo.email }
                }).catch(err => {
                    console.warn("Could not fetch individual responses:", err.message);
                    return { data: [] };
                })
            ]);

            const poll = pollResponse.data;
            const resultsData = resultsResponse.data;
            const userResponses = responsesResponse.data || [];

            // Find the current user's score data
            const userScore = resultsData.userScores?.find(
                score => score.userEmail === userInfo.email
            );

            // Create a map of question ID to user response for easy lookup
            const userResponseMap = {};
            userResponses.forEach(response => {
                userResponseMap[response.questionId] = response.answer;
            });

            // Transform poll questions and match with user responses
            const questions = [];

            if (poll.questions && resultsData.questionResults) {
                poll.questions.forEach((question, index) => {
                    const questionResult = resultsData.questionResults[index];

                    // Find user's answer from responses
                    let userAnswer = 'No answer';
                    let correctAnswer = null;
                    let isCorrect = false;

                    // Find the correct answer from options
                    const correctOption = question.options?.find(opt => opt.isCorrect);
                    if (correctOption) {
                        correctAnswer = correctOption.text;
                    }

                    // Check if we have the user's response for this question
                    if (userResponseMap[question.id]) {
                        userAnswer = userResponseMap[question.id];
                        isCorrect = userAnswer === correctAnswer;
                    } else if (userScore && userScore.completed) {
                        // If we don't have the specific response but the user completed the quiz
                        userAnswer = 'Answer provided';
                    }

                    questions.push({
                        id: question.id,
                        text: question.text,
                        userAnswer: userAnswer,
                        correctAnswer: correctAnswer,
                        isCorrect: isCorrect,
                        type: question.type,
                        options: question.options?.map(opt => ({
                            text: opt.text,
                            isCorrect: opt.isCorrect
                        }))
                    });
                });
            }

            return {
                id: poll.id,
                title: poll.title,
                questions: questions,
                totalQuestions: questions.length,
                correctAnswers: userScore?.score || 0,
                score: userScore?.percentage || 0,
                completed: userScore?.completed || false,
                completedAt: userScore?.completedAt || poll.updatedAt
            };
        } catch (error) {
            console.error("Error fetching quiz details:", error.response?.data?.message || error.message);
            throw error;
        }
    }
};