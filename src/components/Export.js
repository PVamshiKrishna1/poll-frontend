
import jsPDF from 'jspdf';
import { saveAs } from 'file-saver';
export const exportResultsToCSV = (pollResults, selectedPoll) => {
    if (!pollResults || !selectedPoll) return;
    let csvContent = '';
    csvContent += `Poll/Quiz Report: ${selectedPoll.title}\n`;
    csvContent += `Format: ${selectedPoll.type === 'quiz' ? 'Quiz (Scored)' : 'Poll (Non-Scored)'}\n`;
    csvContent += `Total Participants: ${pollResults.totalResponses || 0}\n\n`;
    if (selectedPoll.type === 'quiz' && pollResults.userScores?.length > 0) {
        csvContent += 'Students Scores & Rankings\n';
        csvContent += 'Rank,Student Name,Email Address,Score,Percentage\n';
        pollResults.userScores.forEach((score, index) => {
            csvContent += `${index + 1},"${score.userName}","${score.userEmail}","${score.score}/${score.totalQuestions}",${score.percentage}%\n`;
        });
        csvContent += '\n';
    }
    csvContent += 'Itemized Question Breakdown\n';
    pollResults.questions.forEach((question, qIndex) => {
        csvContent += `\nQuestion ${qIndex + 1}: "${question.text}"\n`;
        csvContent += 'Option,Responses,Percentage,Correct\n';
        question.options.forEach((option, oIndex) => {
            const percentage = Math.round((option.count / Math.max(question.totalResponses, 1)) * 100);
            const isCorrect = selectedPoll.type === 'quiz' && option.isCorrect ? 'Yes' : 'No';
            csvContent += `"${String.fromCharCode(65 + oIndex)}. ${option.text}",${option.count},${percentage}%,${isCorrect}\n`;
        });
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `${selectedPoll.title}_Results.csv`);
};


export const exportResultsToPDF = (pollResults, selectedPoll) => {
    if (!pollResults || !selectedPoll) return;
    const doc = new jsPDF();
    let yPosition = 20;
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text(`Assessment Report: ${selectedPoll.title}`, 20, yPosition);

    yPosition += 10;
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');
    doc.text(`Format: ${selectedPoll.type === 'quiz' ? 'Quiz (Scored)' : 'Poll (Non-Scored)'}`, 20, yPosition);

    yPosition += 8;
    doc.text(`Total Participants: ${pollResults.totalResponses || 0}`, 20, yPosition);

    yPosition += 12;

    if (selectedPoll.type === 'quiz' && pollResults.userScores?.length > 0) {
        doc.setFontSize(13);
        doc.setFont(undefined, 'bold');
        doc.text('Participant Scores & Rankings', 20, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        doc.setFont(undefined, 'bold');
        doc.text('Rank', 20, yPosition);
        doc.text('Name', 35, yPosition);
        doc.text('Email', 80, yPosition);
        doc.text('Score', 140, yPosition);
        doc.text('%', 170, yPosition);
        yPosition += 5;
        doc.line(20, yPosition, 190, yPosition);
        yPosition += 5;

        doc.setFont(undefined, 'normal');
        pollResults.userScores.forEach((score, index) => {
            if (yPosition > 270) {
                doc.addPage();
                yPosition = 20;
            }
            doc.text(`${index + 1}`, 20, yPosition);
            doc.text(score.userName.substring(0, 35), 35, yPosition);
            doc.text(score.userEmail.substring(0, 40), 80, yPosition);
            doc.text(`${score.score}/${score.totalQuestions}`, 140, yPosition);
            doc.text(`${score.percentage}%`, 170, yPosition);
            yPosition += 6;
        });

        yPosition += 10;
    }

    // Questions Section
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }

    doc.setFontSize(13);
    doc.setFont(undefined, 'bold');
    doc.text('Itemized Question Breakdown', 20, yPosition);
    yPosition += 10;

    pollResults.questions.forEach((question, qIndex) => {
        if (yPosition > 250) {
            doc.addPage();
            yPosition = 20;
        }

        doc.setFontSize(11);
        doc.setFont(undefined, 'bold');
        const questionText = `${qIndex + 1}. ${question.text}`;
        const splitQuestion = doc.splitTextToSize(questionText, 160);
        doc.text(splitQuestion, 20, yPosition);
        yPosition += splitQuestion.length * 6 + 3;

        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        question.options.forEach((option, oIndex) => {
            if (yPosition > 280) {
                doc.addPage();
                yPosition = 20;
            }

            const percentage = Math.round((option.count / Math.max(question.totalResponses, 1)) * 100);
            const isCorrect = selectedPoll.type === 'quiz' && option.isCorrect;
            const optionLabel = `${String.fromCharCode(65 + oIndex)}. ${option.text}`;
            const correctTag = isCorrect ? ' ✓ Correct' : '';

            if (isCorrect) {
                doc.setTextColor(0, 100, 0);
            } else {
                doc.setTextColor(0, 0, 0);
            }

            doc.text(`${optionLabel}${correctTag}`, 25, yPosition);
            doc.setTextColor(0, 0, 0);
            doc.text(`${option.count} responses (${percentage}%)`, 140, yPosition);
            yPosition += 6;
        });

        yPosition += 8;
    });
    doc.save(`${selectedPoll.title}_Results.pdf`);
};
