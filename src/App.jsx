import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import { format, addDays, subDays, startOfDay } from 'date-fns'
import { id } from 'date-fns/locale'
import {
    CheckCircle2, Circle, Calendar, TrendingUp, DollarSign,
    Plus, Trash2, ChevronLeft, ChevronRight, BarChart3,
    Target, Smile, Meh, Frown, Save, Settings, Home, ListTodo
} from 'lucide-react'
import { Doughnut, Line, Bar } from 'react-chartjs-2'
import {
    Chart as ChartJS,
    ArcElement,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js'
import './App.css'
import { exportHabitsToCSV, exportTransactionsToCSV, exportSummaryToPDF } from './utils/export'
import { calculateStreak, getStreakEmoji, getStreakColor } from './utils/streak'

ChartJS.register(
    ArcElement,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend
)

function App() {
    const [currentDate, setCurrentDate] = useState(new Date())
    const [allCompletions, setAllCompletions] = useState([])
    const [activeTab, setActiveTab] = useState('habits')
    const [habits, setHabits] = useState([])
    const [completions, setCompletions] = useState([])
    const [transactions, setTransactions] = useState([])
    const [newHabit, setNewHabit] = useState('')
    const [habitType, setHabitType] = useState('daily')
    const [habitCategory, setHabitCategory] = useState('health')
    const [mood, setMood] = useState(null)
    const [dailyNote, setDailyNote] = useState('')
    const [energyLevels, setEnergyLevels] = useState({
        morning: null,
        afternoon: null,
        evening: null
    })
    const [showAddHabit, setShowAddHabit] = useState(false)
    const [showAddTransaction, setShowAddTransaction] = useState(false)
    const [newTransaction, setNewTransaction] = useState({
        type: 'expense',
        amount: '',
        category: 'food',
        description: ''
    })
    const [editingTransaction, setEditingTransaction] = useState(null)
    const [editTransactionData, setEditTransactionData] = useState({
        type: 'expense',
        amount: '',
        category: 'food',
        description: ''
    })
    const [totalAllExpense, setTotalAllExpense] = useState(0)
    const [editingHabit, setEditingHabit] = useState(null)
    const [editHabitData, setEditHabitData] = useState({
        name: '',
        type: 'daily',
        category: 'health'
    })
    const dateString = format(currentDate, 'yyyy-MM-dd')
    const [mitTasks, setMitTasks] = useState([])
    const [newMitTask, setNewMitTask] = useState('')
    const [showAddMit, setShowAddMit] = useState(false)

    // Load data
    useEffect(() => {
        loadHabits()
        loadCompletions()
        loadAllCompletions()
        loadTransactions()
        loadTotalExpense()
        loadMitTasks()
        loadDailyData()
    }, [currentDate])

    const loadHabits = async () => {
        const { data, error } = await supabase
            .from('habits')
            .select('*')
            .order('created_at', { ascending: false })

        if (!error && data) {
            // Filter: daily habits (muncul setiap hari) + flexible habits (hanya di tanggal nya)
            const filteredHabits = data.filter(habit => {
                if (habit.type === 'daily') return true
                if (habit.type === 'flexible' && habit.date === dateString) return true
                return false
            })
            setHabits(filteredHabits)
        }
    }

    const loadCompletions = async () => {
        const { data, error } = await supabase
            .from('completions')
            .select('*')
            .eq('date', dateString)

        if (error) {
            console.error('Error loading completions:', error)
        } else if (data) {
            setCompletions(data)
        }
    }

    const loadAllCompletions = async () => {
        const { data, error } = await supabase
            .from('completions')
            .select('*')
            .order('date', { ascending: false })

        if (!error && data) setAllCompletions(data)
    }

    const loadTransactions = async () => {
        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('date', dateString)
            .order('created_at', { ascending: false })

        if (error) {
            console.error('Error loading transactions:', error)
        } else if (data) {
            setTransactions(data)
        }
    }

    const loadDailyData = async () => {
        const { data, error } = await supabase
            .from('daily_data')
            .select('*')
            .eq('date', dateString)
            .maybeSingle()

        if (data) {
            setMood(data.mood)
            setDailyNote(data.note || '')
            setEnergyLevels({
                morning: data.energy_morning,
                afternoon: data.energy_afternoon,
                evening: data.energy_evening
            })
        } else {
            setMood(null)
            setDailyNote('')
            setEnergyLevels({
                morning: null,
                afternoon: null,
                evening: null
            })
        }
    }

    const loadTotalExpense = async () => {
        const { data, error } = await supabase
            .from('transactions')
            .select('amount')
            .eq('type', 'expense')

        if (!error && data) {
            const total = data.reduce((sum, t) => sum + t.amount, 0)
            setTotalAllExpense(total)
        }
    }

    const addHabit = async () => {
        if (!newHabit.trim()) return

        const habitData = {
            name: newHabit,
            type: habitType,
            category: habitCategory
        }

        // Jika flexible, simpan tanggal hari ini
        if (habitType === 'flexible') {
            habitData.date = dateString
        }

        const { error } = await supabase
            .from('habits')
            .insert([habitData])

        if (!error) {
            setNewHabit('')
            setShowAddHabit(false)
            loadHabits()
        }
    }

    const deleteHabit = async (id) => {
        const { error } = await supabase
            .from('habits')
            .delete()
            .eq('id', id)

        if (!error) loadHabits()
    }

    const startEditHabit = (habit) => {
        setEditingHabit(habit.id)
        setEditHabitData({
            name: habit.name,
            type: habit.type,
            category: habit.category
        })
    }

    const cancelEditHabit = () => {
        setEditingHabit(null)
        setEditHabitData({
            name: '',
            type: 'daily',
            category: 'health'
        })
    }

    const updateHabit = async () => {
        if (!editHabitData.name.trim()) return

        const updateData = {
            name: editHabitData.name,
            type: editHabitData.type,
            category: editHabitData.category
        }

        // Jika diubah ke flexible, tambahkan date
        if (editHabitData.type === 'flexible') {
            updateData.date = dateString
        } else {
            // Jika diubah ke daily, hapus date
            updateData.date = null
        }

        const { error } = await supabase
            .from('habits')
            .update(updateData)
            .eq('id', editingHabit)

        if (!error) {
            cancelEditHabit()
            loadHabits()
        }
    }

    // MIT Functions
    const loadMitTasks = async () => {
        const { data, error } = await supabase
            .from('mit_tasks')
            .select('*')
            .eq('date', dateString)
            .order('priority', { ascending: true })

        if (error) {
            console.error('Error loading MIT tasks:', error)
        } else if (data) {
            setMitTasks(data)
        }
    }

    const addMitTask = async () => {
        if (!newMitTask.trim()) return
        if (mitTasks.length >= 3) {
            alert('Maksimal 3 MIT tasks per hari!')
            return
        }

        const { error } = await supabase
            .from('mit_tasks')
            .insert([{
                task: newMitTask,
                date: dateString,
                priority: mitTasks.length + 1,
                completed: false
            }])

        if (!error) {
            setNewMitTask('')
            setShowAddMit(false)
            loadMitTasks()
        }
    }

    const toggleMitTask = async (taskId, currentCompleted) => {
        const { error } = await supabase
            .from('mit_tasks')
            .update({ completed: !currentCompleted })
            .eq('id', taskId)

        if (!error) loadMitTasks()
    }

    const deleteMitTask = async (taskId) => {
        const { error } = await supabase
            .from('mit_tasks')
            .delete()
            .eq('id', taskId)

        if (!error) loadMitTasks()
    }

    const toggleHabit = async (habitId) => {
        const existing = completions.find(c => c.habit_id === habitId)

        if (existing) {
            // Already completed, cannot uncheck
            return
        } else {
            const { error } = await supabase
                .from('completions')
                .insert([{
                    habit_id: habitId,
                    date: dateString
                }])

            if (!error) loadCompletions()
        }
    }

    const addTransaction = async () => {
        if (!newTransaction.amount) return

        const { error } = await supabase
            .from('transactions')
            .insert([{
                ...newTransaction,
                amount: parseFloat(newTransaction.amount),
                date: dateString
            }])

        if (!error) {
            setNewTransaction({
                type: 'expense',
                amount: '',
                category: 'food',
                description: ''
            })
            setShowAddTransaction(false)
            loadTransactions()
        }
    }

    const startEditTransaction = (transaction) => {
        setEditingTransaction(transaction.id)
        setEditTransactionData({
            type: transaction.type,
            amount: transaction.amount.toString(),
            category: transaction.category,
            description: transaction.description || ''
        })
    }

    const cancelEditTransaction = () => {
        setEditingTransaction(null)
        setEditTransactionData({
            type: 'expense',
            amount: '',
            category: 'food',
            description: ''
        })
    }

    const updateTransaction = async () => {
        if (!editTransactionData.amount) return

        const { error } = await supabase
            .from('transactions')
            .update({
                type: editTransactionData.type,
                amount: parseFloat(editTransactionData.amount),
                category: editTransactionData.category,
                description: editTransactionData.description
            })
            .eq('id', editingTransaction)

        if (!error) {
            cancelEditTransaction()
            loadTransactions()
        }
    }

    const deleteTransaction = async (id) => {
        const { error } = await supabase
            .from('transactions')
            .delete()
            .eq('id', id)

        if (!error) loadTransactions()
    }

    const saveDailyData = async () => {
        const { error } = await supabase
            .from('daily_data')
            .upsert([{
                date: dateString,
                mood,
                note: dailyNote,
                energy_morning: energyLevels.morning,
                energy_afternoon: energyLevels.afternoon,
                energy_evening: energyLevels.evening
            }], { onConflict: 'date' })

        if (!error) {
            alert('Daily data saved!')
        }
    }

    const handleExportHabits = () => {
        exportHabitsToCSV(habits, completions)
    }

    const handleExportTransactions = () => {
        exportTransactionsToCSV(transactions)
    }

    const handleExportSummary = () => {
        const data = {
            date: dateString,
            habitsTotal: todayStats.total,
            habitsCompleted: todayStats.completed,
            completionRate: todayStats.percentage,
            income: todayMoney.income,
            expense: todayMoney.expense,
            balance: todayMoney.balance,
            mood: mood,
            note: dailyNote
        }
        exportSummaryToPDF(data)
    }

    const isCompleted = (habitId) => {
        return completions.some(c => c.habit_id === habitId)
    }

    const categories = {
        health: '🏃',
        work: '💼',
        spiritual: '🕌',
        learning: '📚',
        family: '👨‍👩‍👧‍👦',
        hobby: '🎨'
    }

    const transactionCategories = {
        food: '🍔',
        transport: '🚗',
        health: '⚕️',
        education: '📚',
        entertainment: '🎬',
        bills: '🧾',
        shopping: '🛒',
        income: '💰',
        other: '📦'
    }

    // Statistics calculations
    const todayStats = {
        total: habits.length,
        completed: completions.length,
        percentage: habits.length > 0 ? Math.round((completions.length / habits.length) * 100) : 0
    }

    const todayMoney = {
        income: transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
        expense: transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
    }
    todayMoney.balance = todayMoney.income - todayMoney.expense

    return (
        <div className="app">
            <header className="header">
                <h1>📊 Daily Life Tracker</h1>
                <div className="date-nav">
                    <button onClick={() => setCurrentDate(subDays(currentDate, 1))} className="nav-btn">
                        <ChevronLeft size={20} />
                    </button>
                    <h2>{format(currentDate, 'EEEE, dd MMMM yyyy', { locale: id })}</h2>
                    <button onClick={() => setCurrentDate(addDays(currentDate, 1))} className="nav-btn">
                        <ChevronRight size={20} />
                    </button>
                    <button onClick={() => setCurrentDate(new Date())} className="today-btn">
                        Hari Ini
                    </button>
                </div>
            </header>

            <nav className="tabs">
                <button
                    className={activeTab === 'habits' ? 'active' : ''}
                    onClick={() => setActiveTab('habits')}
                >
                    <ListTodo size={20} /> Habits
                </button>
                <button
                    className={activeTab === 'money' ? 'active' : ''}
                    onClick={() => setActiveTab('money')}
                >
                    <DollarSign size={20} /> Money
                </button>
                <button
                    className={activeTab === 'stats' ? 'active' : ''}
                    onClick={() => setActiveTab('stats')}
                >
                    <BarChart3 size={20} /> Statistics
                </button>
                <button
                    className={activeTab === 'daily' ? 'active' : ''}
                    onClick={() => setActiveTab('daily')}
                >
                    <Smile size={20} /> Daily
                </button>
            </nav>

            <main className="content">
                {activeTab === 'habits' && (
                    <div className="habits-section">
                        {/* MIT Section */}
                        <div className="mit-section">
                            <div className="mit-header">
                                <h4>🎯 MIT - Most Important Tasks (Max 3)</h4>
                                {mitTasks.length < 3 && (
                                    <button onClick={() => setShowAddMit(!showAddMit)} className="add-mit-btn">
                                        <Plus size={16} /> Add MIT
                                    </button>
                                )}
                            </div>

                            {showAddMit && (
                                <div className="mit-add-form">
                                    <input
                                        type="text"
                                        value={newMitTask}
                                        onChange={(e) => setNewMitTask(e.target.value)}
                                        placeholder="Apa task paling penting hari ini?"
                                        className="input"
                                        maxLength={100}
                                    />
                                    <div className="form-actions">
                                        <button onClick={addMitTask} className="save-btn">Add</button>
                                        <button onClick={() => setShowAddMit(false)} className="cancel-btn">Cancel</button>
                                    </div>
                                </div>
                            )}

                            <div className="mit-list">
                                {mitTasks.length === 0 ? (
                                    <div className="mit-empty">
                                        <Target size={32} />
                                        <p>Belum ada MIT hari ini. Tambahkan 3 task paling penting!</p>
                                    </div>
                                ) : (
                                    mitTasks.map((task, index) => (
                                        <div key={task.id} className={`mit-item ${task.completed ? 'completed' : ''}`}>
                                            <div className="mit-priority">{index + 1}</div>
                                            <button
                                                onClick={() => toggleMitTask(task.id, task.completed)}
                                                className="mit-check-btn"
                                            >
                                                {task.completed ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                                            </button>
                                            <div className="mit-task-text">{task.task}</div>
                                            <button onClick={() => deleteMitTask(task.id)} className="delete-btn-small">
                                                🗑️
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>

                            {mitTasks.length > 0 && (
                                <div className="mit-progress">
                                    {mitTasks.filter(t => t.completed).length} / {mitTasks.length} completed
                                </div>
                            )}
                        </div>

                        {/* Divider */}
                        <div className="section-divider"></div>
                        <div className="section-header">
                            <h3>Daily Habits Tracker</h3>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button onClick={handleExportHabits} className="export-btn">
                                    📥 Export CSV
                                </button>
                                <button onClick={() => setShowAddHabit(!showAddHabit)} className="add-btn">
                                    <Plus size={18} /> Add Habit
                                </button>
                            </div>
                        </div>

                        {showAddHabit && (
                            <div className="add-form">
                                <input
                                    type="text"
                                    value={newHabit}
                                    onChange={(e) => setNewHabit(e.target.value)}
                                    placeholder="Nama kegiatan..."
                                    className="input"
                                />
                                <select value={habitType} onChange={(e) => setHabitType(e.target.value)} className="select">
                                    <option value="daily">Daily (Wajib Setiap Hari)</option>
                                    <option value="flexible">Flexible (Opsional)</option>
                                </select>
                                <select value={habitCategory} onChange={(e) => setHabitCategory(e.target.value)} className="select">
                                    <option value="health">🏃 Kesehatan</option>
                                    <option value="work">💼 Pekerjaan</option>
                                    <option value="spiritual">🕌 Spiritual</option>
                                    <option value="learning">📚 Belajar</option>
                                    <option value="family">👨‍👩‍👧‍👦 Keluarga</option>
                                    <option value="hobby">🎨 Hobi</option>
                                </select>
                                <div className="form-actions">
                                    <button onClick={addHabit} className="save-btn">Save</button>
                                    <button onClick={() => setShowAddHabit(false)} className="cancel-btn">Cancel</button>
                                </div>
                            </div>
                        )}

                        <div className="progress-card">
                            <div className="progress-header">
                                <span>Progress Hari Ini</span>
                                <span className="progress-text">{todayStats.completed}/{todayStats.total}</span>
                            </div>
                            <div className="progress-bar">
                                <div className="progress-fill" style={{ width: `${todayStats.percentage}%` }}></div>
                            </div>
                            <div className="progress-percent">{todayStats.percentage}% Complete</div>
                        </div>

                        <div className="habits-list">
                            {habits.length === 0 ? (
                                <div className="empty-state">
                                    <Target size={48} />
                                    <p>Belum ada kegiatan. Tambahkan kegiatan pertamamu!</p>
                                </div>
                            ) : (
                                habits.map(habit => {
                                    const completed = isCompleted(habit.id)
                                    const streak = calculateStreak(habit.id, allCompletions, currentDate)
                                    const streakEmoji = getStreakEmoji(streak.current)
                                    const streakColor = getStreakColor(streak.current)
                                    const isEditing = editingHabit === habit.id

                                    // DEBUG - hapus setelah fix
                                    console.log('Habit:', habit.name, 'Streak:', streak, 'AllCompletions:', allCompletions.length)

                                    if (isEditing) {
                                        return (
                                            <div key={habit.id} className="habit-edit-form">
                                                <input
                                                    type="text"
                                                    value={editHabitData.name}
                                                    onChange={(e) => setEditHabitData({ ...editHabitData, name: e.target.value })}
                                                    placeholder="Nama kegiatan..."
                                                    className="input"
                                                />
                                                <select
                                                    value={editHabitData.type}
                                                    onChange={(e) => setEditHabitData({ ...editHabitData, type: e.target.value })}
                                                    className="select"
                                                >
                                                    <option value="daily">Daily (Wajib Setiap Hari)</option>
                                                    <option value="flexible">Flexible (Opsional)</option>
                                                </select>
                                                <select
                                                    value={editHabitData.category}
                                                    onChange={(e) => setEditHabitData({ ...editHabitData, category: e.target.value })}
                                                    className="select"
                                                >
                                                    <option value="health">🏃 Kesehatan</option>
                                                    <option value="work">💼 Pekerjaan</option>
                                                    <option value="spiritual">🕌 Spiritual</option>
                                                    <option value="learning">📚 Belajar</option>
                                                    <option value="family">👨‍👩‍👧‍👦 Keluarga</option>
                                                    <option value="hobby">🎨 Hobi</option>
                                                </select>
                                                <div className="form-actions">
                                                    <button onClick={updateHabit} className="save-btn">Update</button>
                                                    <button onClick={cancelEditHabit} className="cancel-btn">Cancel</button>
                                                </div>
                                            </div>
                                        )
                                    }

                                    return (
                                        <div key={habit.id} className={`habit-item ${completed ? 'completed' : ''}`}>
                                            <button
                                                onClick={() => toggleHabit(habit.id)}
                                                className="check-btn"
                                                disabled={completed}
                                            >
                                                {completed ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                                            </button>
                                            <div className="habit-info">
                                                <div className="habit-name">
                                                    <span className="habit-icon">{categories[habit.category]}</span>
                                                    {habit.name}
                                                    {streak.current > 0 && (
                                                        <span className="streak-badge" style={{ backgroundColor: streakColor }}>
                                                            {streakEmoji} {streak.current}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="habit-meta">
                                                    <span className={`badge ${habit.type}`}>{habit.type === 'daily' ? 'Wajib' : 'Opsional'}</span>
                                                    <span className="badge">{habit.category}</span>
                                                    {streak.longest > 0 && (
                                                        <span className="badge longest-streak">
                                                            🏅 Best: {streak.longest}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <button onClick={() => startEditHabit(habit)} className="edit-habit-btn">
                                                ✏️ Edit
                                            </button>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'money' && (
                    <div className="money-section">
                        <div className="section-header">
                            <h3>Money Management</h3>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button onClick={handleExportTransactions} className="export-btn">
                                    📥 Export CSV
                                </button>
                                <button onClick={() => setShowAddTransaction(!showAddTransaction)} className="add-btn">
                                    <Plus size={18} /> Add Transaction
                                </button>
                            </div>
                        </div>

                        {showAddTransaction && (
                            <div className="add-form">
                                <select
                                    value={newTransaction.type}
                                    onChange={(e) => setNewTransaction({ ...newTransaction, type: e.target.value })}
                                    className="select"
                                >
                                    <option value="expense">Pengeluaran</option>
                                    <option value="income">Pemasukan</option>
                                </select>
                                <input
                                    type="number"
                                    value={newTransaction.amount}
                                    onChange={(e) => setNewTransaction({ ...newTransaction, amount: e.target.value })}
                                    placeholder="Jumlah (Rp)"
                                    className="input"
                                />
                                <select
                                    value={newTransaction.category}
                                    onChange={(e) => setNewTransaction({ ...newTransaction, category: e.target.value })}
                                    className="select"
                                >
                                    <option value="food">🍔 Makanan</option>
                                    <option value="transport">🚗 Transportasi</option>
                                    <option value="health">⚕️ Kesehatan</option>
                                    <option value="education">📚 Pendidikan</option>
                                    <option value="entertainment">🎬 Hiburan</option>
                                    <option value="bills">🧾 Tagihan</option>
                                    <option value="shopping">🛒 Belanja</option>
                                    <option value="income">💰 Pendapatan</option>
                                    <option value="other">📦 Lainnya</option>
                                </select>
                                <input
                                    type="text"
                                    value={newTransaction.description}
                                    onChange={(e) => setNewTransaction({ ...newTransaction, description: e.target.value })}
                                    placeholder="Keterangan..."
                                    className="input"
                                />
                                <div className="form-actions">
                                    <button onClick={addTransaction} className="save-btn">Save</button>
                                    <button onClick={() => setShowAddTransaction(false)} className="cancel-btn">Cancel</button>
                                </div>
                            </div>
                        )}

                        <div className="money-summary">
                            <div className="money-card income">
                                <div className="money-label">Pemasukan</div>
                                <div className="money-amount">Rp {todayMoney.income.toLocaleString('id-ID')}</div>
                            </div>
                            <div className="money-card expense">
                                <div className="money-label">Pengeluaran</div>
                                <div className="money-amount">Rp {todayMoney.expense.toLocaleString('id-ID')}</div>
                            </div>
                            <div className="money-card total-expense">
                                <div className="money-label">Total Pengeluaran (All Time)</div>
                                <div className="money-amount">Rp {totalAllExpense.toLocaleString('id-ID')}</div>
                            </div>
                            <div className={`money-card balance ${todayMoney.balance >= 0 ? 'positive' : 'negative'}`}>
                                <div className="money-label">Saldo</div>
                                <div className="money-amount">Rp {todayMoney.balance.toLocaleString('id-ID')}</div>
                            </div>
                        </div>

                        <div className="transactions-list">
                            {transactions.length === 0 ? (
                                <div className="empty-state">
                                    <DollarSign size={48} />
                                    <p>Belum ada transaksi hari ini</p>
                                </div>
                            ) : (
                                transactions.map(transaction => {
                                    const isEditing = editingTransaction === transaction.id

                                    if (isEditing) {
                                        return (
                                            <div key={transaction.id} className="transaction-edit-form">
                                                <select
                                                    value={editTransactionData.type}
                                                    onChange={(e) => setEditTransactionData({ ...editTransactionData, type: e.target.value })}
                                                    className="select"
                                                >
                                                    <option value="expense">Pengeluaran</option>
                                                    <option value="income">Pemasukan</option>
                                                </select>
                                                <input
                                                    type="number"
                                                    value={editTransactionData.amount}
                                                    onChange={(e) => setEditTransactionData({ ...editTransactionData, amount: e.target.value })}
                                                    placeholder="Jumlah (Rp)"
                                                    className="input"
                                                />
                                                <select
                                                    value={editTransactionData.category}
                                                    onChange={(e) => setEditTransactionData({ ...editTransactionData, category: e.target.value })}
                                                    className="select"
                                                >
                                                    <option value="food">🍔 Makanan</option>
                                                    <option value="transport">🚗 Transportasi</option>
                                                    <option value="health">⚕️ Kesehatan</option>
                                                    <option value="education">📚 Pendidikan</option>
                                                    <option value="entertainment">🎬 Hiburan</option>
                                                    <option value="bills">🧾 Tagihan</option>
                                                    <option value="shopping">🛒 Belanja</option>
                                                    <option value="income">💰 Pendapatan</option>
                                                    <option value="other">📦 Lainnya</option>
                                                </select>
                                                <input
                                                    type="text"
                                                    value={editTransactionData.description}
                                                    onChange={(e) => setEditTransactionData({ ...editTransactionData, description: e.target.value })}
                                                    placeholder="Keterangan..."
                                                    className="input"
                                                />
                                                <div className="form-actions">
                                                    <button onClick={updateTransaction} className="save-btn">Update</button>
                                                    <button onClick={cancelEditTransaction} className="cancel-btn">Cancel</button>
                                                </div>
                                            </div>
                                        )
                                    }

                                    return (
                                        <div key={transaction.id} className={`transaction-item ${transaction.type}`}>
                                            <div className="transaction-icon">
                                                {transactionCategories[transaction.category]}
                                            </div>
                                            <div className="transaction-info">
                                                <div className="transaction-desc">{transaction.description || transaction.category}</div>
                                                <div className="transaction-category">{transaction.category}</div>
                                            </div>
                                            <div className={`transaction-amount ${transaction.type}`}>
                                                {transaction.type === 'income' ? '+' : '-'}Rp {transaction.amount.toLocaleString('id-ID')}
                                            </div>
                                            <div className="transaction-actions">
                                                <button onClick={() => startEditTransaction(transaction)} className="edit-btn">
                                                    ✏️
                                                </button>
                                                <button onClick={() => deleteTransaction(transaction.id)} className="delete-btn-small">
                                                    🗑️
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'stats' && (
                    <div className="stats-section">
                        <h3>Statistics & Analytics</h3>

                        <div className="chart-grid">
                            <div className="chart-card">
                                <h4>Habit Completion Today</h4>
                                <Doughnut
                                    data={{
                                        labels: ['Completed', 'Remaining'],
                                        datasets: [{
                                            data: [todayStats.completed, todayStats.total - todayStats.completed],
                                            backgroundColor: ['#10b981', '#e5e7eb'],
                                            borderWidth: 0
                                        }]
                                    }}
                                    options={{
                                        plugins: {
                                            legend: {
                                                position: 'bottom'
                                            }
                                        }
                                    }}
                                />
                            </div>

                            <div className="chart-card">
                                <h4>Money Breakdown Today</h4>
                                <Doughnut
                                    data={{
                                        labels: ['Income', 'Expense'],
                                        datasets: [{
                                            data: [todayMoney.income, todayMoney.expense],
                                            backgroundColor: ['#10b981', '#ef4444'],
                                            borderWidth: 0
                                        }]
                                    }}
                                    options={{
                                        plugins: {
                                            legend: {
                                                position: 'bottom'
                                            }
                                        }
                                    }}
                                />
                            </div>
                        </div>

                        <div className="stats-cards">
                            <div className="stat-card">
                                <div className="stat-icon">🎯</div>
                                <div className="stat-value">{todayStats.percentage}%</div>
                                <div className="stat-label">Completion Rate</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon">✅</div>
                                <div className="stat-value">{todayStats.completed}</div>
                                <div className="stat-label">Tasks Done</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon">💰</div>
                                <div className="stat-value">Rp {Math.abs(todayMoney.balance).toLocaleString('id-ID')}</div>
                                <div className="stat-label">{todayMoney.balance >= 0 ? 'Surplus' : 'Deficit'}</div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'daily' && (
                    <div className="daily-section">
                        <h3>Daily Reflection</h3>

                        <div className="mood-selector">
                            <h4>Bagaimana mood kamu hari ini?</h4>
                            <div className="mood-buttons">
                                <button
                                    className={`mood-btn ${mood === 'happy' ? 'active' : ''}`}
                                    onClick={() => setMood('happy')}
                                >
                                    <Smile size={32} />
                                    <span>Happy</span>
                                </button>
                                <button
                                    className={`mood-btn ${mood === 'neutral' ? 'active' : ''}`}
                                    onClick={() => setMood('neutral')}
                                >
                                    <Meh size={32} />
                                    <span>Neutral</span>
                                </button>
                                <button
                                    className={`mood-btn ${mood === 'sad' ? 'active' : ''}`}
                                    onClick={() => setMood('sad')}
                                >
                                    <Frown size={32} />
                                    <span>Sad</span>
                                </button>
                            </div>
                        </div>

                        {/* Energy Level Tracker */}
                        <div className="energy-tracker">
                            <h4>⚡ Energy Level Tracker</h4>
                            <p className="energy-subtitle">Rate your energy (1 = Low, 10 = High)</p>

                            <div className="energy-time-blocks">
                                {/* Morning */}
                                <div className="energy-block">
                                    <div className="energy-label">🌅 Morning</div>
                                    <div className="energy-scale">
                                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(level => (
                                            <button
                                                key={`morning-${level}`}
                                                className={`energy-btn ${energyLevels.morning === level ? 'active' : ''}`}
                                                onClick={() => setEnergyLevels({ ...energyLevels, morning: level })}
                                                style={{
                                                    backgroundColor: energyLevels.morning === level
                                                        ? `hsl(${(level - 1) * 12}, 80%, 50%)`
                                                        : '#f3f4f6'
                                                }}
                                            >
                                                {level}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Afternoon */}
                                <div className="energy-block">
                                    <div className="energy-label">☀️ Afternoon</div>
                                    <div className="energy-scale">
                                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(level => (
                                            <button
                                                key={`afternoon-${level}`}
                                                className={`energy-btn ${energyLevels.afternoon === level ? 'active' : ''}`}
                                                onClick={() => setEnergyLevels({ ...energyLevels, afternoon: level })}
                                                style={{
                                                    backgroundColor: energyLevels.afternoon === level
                                                        ? `hsl(${(level - 1) * 12}, 80%, 50%)`
                                                        : '#f3f4f6'
                                                }}
                                            >
                                                {level}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Evening */}
                                <div className="energy-block">
                                    <div className="energy-label">🌙 Evening</div>
                                    <div className="energy-scale">
                                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(level => (
                                            <button
                                                key={`evening-${level}`}
                                                className={`energy-btn ${energyLevels.evening === level ? 'active' : ''}`}
                                                onClick={() => setEnergyLevels({ ...energyLevels, evening: level })}
                                                style={{
                                                    backgroundColor: energyLevels.evening === level
                                                        ? `hsl(${(level - 1) * 12}, 80%, 50%)`
                                                        : '#f3f4f6'
                                                }}
                                            >
                                                {level}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Energy Summary */}
                            {(energyLevels.morning || energyLevels.afternoon || energyLevels.evening) && (
                                <div className="energy-summary">
                                    <div className="energy-avg">
                                        Average Energy: {
                                            Math.round(
                                                ([energyLevels.morning, energyLevels.afternoon, energyLevels.evening]
                                                    .filter(v => v !== null)
                                                    .reduce((sum, v) => sum + v, 0) /
                                                    [energyLevels.morning, energyLevels.afternoon, energyLevels.evening]
                                                        .filter(v => v !== null).length) * 10
                                            ) / 10
                                        } / 10
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="notes-section">
                            <h4>Catatan Hari Ini</h4>
                            <textarea
                                value={dailyNote}
                                onChange={(e) => setDailyNote(e.target.value)}
                                placeholder="Tulis refleksi, pencapaian, atau hal menarik hari ini..."
                                className="notes-textarea"
                                rows={6}
                            />
                        </div>

                        <button onClick={handleExportSummary} className="export-summary-btn">
                            📄 Download Summary (PDF)
                        </button>

                        <button onClick={saveDailyData} className="save-daily-btn">
                            <Save size={20} /> Simpan Daily Reflection
                        </button>

                        <div className="daily-summary">
                            <h4>Ringkasan Hari Ini</h4>
                            <div className="summary-grid">
                                <div className="summary-item">
                                    <span className="summary-label">Habits Completed:</span>
                                    <span className="summary-value">{todayStats.completed}/{todayStats.total}</span>
                                </div>
                                <div className="summary-item">
                                    <span className="summary-label">Mood:</span>
                                    <span className="summary-value">{mood ? mood.toUpperCase() : 'Not set'}</span>
                                </div>
                                <div className="summary-item">
                                    <span className="summary-label">Money Balance:</span>
                                    <span className={`summary-value ${todayMoney.balance >= 0 ? 'positive' : 'negative'}`}>
                                        Rp {todayMoney.balance.toLocaleString('id-ID')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    )
}

export default App