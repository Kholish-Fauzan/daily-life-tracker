import { format, subDays, parseISO } from 'date-fns'

// Calculate streak for a specific habit
export const calculateStreak = (habitId, allCompletions, currentDate = new Date()) => {
    // Filter completions for this habit
    const habitCompletions = allCompletions
        .filter(c => c.habit_id === habitId)
        .map(c => c.date)
        .sort()

    if (habitCompletions.length === 0) {
        return { current: 0, longest: 0 }
    }

    let currentStreak = 0
    let longestStreak = 0
    let tempStreak = 0

    // Check dari hari ini mundur
    let checkDate = format(currentDate, 'yyyy-MM-dd')
    const completionSet = new Set(habitCompletions)

    // Hitung current streak (dari hari ini mundur)
    while (completionSet.has(checkDate)) {
        currentStreak++
        checkDate = format(subDays(parseISO(checkDate), 1), 'yyyy-MM-dd')
    }

    // Hitung longest streak
    for (let i = 0; i < habitCompletions.length; i++) {
        if (i === 0) {
            tempStreak = 1
        } else {
            const prevDate = parseISO(habitCompletions[i - 1])
            const currDate = parseISO(habitCompletions[i])
            const dayDiff = Math.floor((currDate - prevDate) / (1000 * 60 * 60 * 24))

            if (dayDiff === 1) {
                tempStreak++
            } else {
                longestStreak = Math.max(longestStreak, tempStreak)
                tempStreak = 1
            }
        }
    }
    longestStreak = Math.max(longestStreak, tempStreak)

    return {
        current: currentStreak,
        longest: longestStreak
    }
}

// Get streak emoji based on count
export const getStreakEmoji = (streakCount) => {
    if (streakCount >= 30) return '🏆'
    if (streakCount >= 21) return '💎'
    if (streakCount >= 14) return '⭐'
    if (streakCount >= 7) return '🔥'
    if (streakCount >= 3) return '✨'
    return ''
}

// Get streak color
export const getStreakColor = (streakCount) => {
    if (streakCount >= 30) return '#f59e0b' // gold
    if (streakCount >= 21) return '#8b5cf6' // purple
    if (streakCount >= 14) return '#3b82f6' // blue
    if (streakCount >= 7) return '#ef4444' // red
    if (streakCount >= 3) return '#10b981' // green
    return '#6b7280' // gray
}