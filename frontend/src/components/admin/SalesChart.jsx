
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts'

import styles from './SalesChart.module.css'

// Temporary weekly revenue data.
// Later, we will replace this with real backend data.
const salesData = [
    { day: 'Mon', revenue: 3200 },
    { day: 'Tue', revenue: 4500 },
    { day: 'Wed', revenue: 3800 },
    { day: 'Thu', revenue: 5200 },
    { day: 'Fri', revenue: 6100 },
    { day: 'Sat', revenue: 7500 },
    { day: 'Sun', revenue: 6800 },
]

// Displays the restaurant's weekly revenue.
function SalesChart() {
    return (
        <div className={styles.chartCard}>
            <div className={styles.chartHeader}>
                <div>
                    <h2>Sales Overview</h2>
                    <p>Weekly revenue performance</p>
                </div>

                <span className={styles.chartLabel}>This Week</span>
            </div>

            <div className={styles.chartContainer}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={salesData}
                        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#496b4c" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#496b4c" stopOpacity={0.02} />
                            </linearGradient>
                        </defs>

                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eeeDE6" />

                        <XAxis
                            dataKey="day"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#85877e', fontSize: 12 }}
                        />

                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#85877e', fontSize: 11 }}
                            tickFormatter={(value) => `₹${value / 1000}k`}
                        />

                        <Tooltip
                            formatter={(value) => [
                                `₹${Number(value).toLocaleString('en-IN')}`,
                                'Revenue',
                            ]}
                        />

                        <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#496b4c"
                            strokeWidth={2.5}
                            fill="url(#revenueGradient)"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}

export default SalesChart
