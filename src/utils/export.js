import jsPDF from 'jspdf'
import 'jspdf-autotable'

// Export habits to CSV
export const exportHabitsToCSV = (habits, completions) => {
  const headers = ['Habit Name', 'Type', 'Category', 'Status', 'Created At']
  
  const rows = habits.map(habit => {
    const completed = completions.some(c => c.habit_id === habit.id)
    return [
      habit.name,
      habit.type === 'daily' ? 'Wajib' : 'Opsional',
      habit.category,
      completed ? 'Completed' : 'Pending',
      new Date(habit.created_at).toLocaleDateString('id-ID')
    ]
  })

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n')

  downloadFile(csvContent, 'habits-tracker.csv', 'text/csv')
}

// Export transactions to CSV
export const exportTransactionsToCSV = (transactions) => {
  const headers = ['Date', 'Type', 'Category', 'Amount', 'Description']
  
  const rows = transactions.map(t => [
    t.date,
    t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
    t.category,
    `Rp ${t.amount.toLocaleString('id-ID')}`,
    t.description || '-'
  ])

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n')

  downloadFile(csvContent, 'transactions.csv', 'text/csv')
}

// Export summary to PDF
export const exportSummaryToPDF = (data) => {
  const doc = new jsPDF()
  
  // Title
  doc.setFontSize(20)
  doc.text('Daily Life Tracker - Summary Report', 14, 20)
  
  // Date
  doc.setFontSize(12)
  doc.text(`Date: ${data.date}`, 14, 30)
  
  // Habits Summary
  doc.setFontSize(16)
  doc.text('Habits Summary', 14, 45)
  
  doc.autoTable({
    startY: 50,
    head: [['Metric', 'Value']],
    body: [
      ['Total Habits', data.habitsTotal],
      ['Completed', data.habitsCompleted],
      ['Completion Rate', `${data.completionRate}%`]
    ]
  })
  
  // Money Summary
  const finalY = doc.lastAutoTable.finalY + 10
  doc.setFontSize(16)
  doc.text('Money Summary', 14, finalY)
  
  doc.autoTable({
    startY: finalY + 5,
    head: [['Category', 'Amount']],
    body: [
      ['Income', `Rp ${data.income.toLocaleString('id-ID')}`],
      ['Expense', `Rp ${data.expense.toLocaleString('id-ID')}`],
      ['Balance', `Rp ${data.balance.toLocaleString('id-ID')}`]
    ]
  })
  
  // Mood
  if (data.mood) {
    const moodY = doc.lastAutoTable.finalY + 10
    doc.setFontSize(16)
    doc.text('Daily Reflection', 14, moodY)
    doc.setFontSize(12)
    doc.text(`Mood: ${data.mood.toUpperCase()}`, 14, moodY + 10)
    
    if (data.note) {
      doc.text('Notes:', 14, moodY + 20)
      const splitNote = doc.splitTextToSize(data.note, 180)
      doc.text(splitNote, 14, moodY + 27)
    }
  }
  
  doc.save(`daily-tracker-${data.date}.pdf`)
}

// Helper function to download file
const downloadFile = (content, filename, type) => {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}