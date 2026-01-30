'use server';

import { appendLog, getTodayLogs, updateLog, deleteLog, WorkLog, getAllLogs, getProjects } from '@/lib/googleSheets';
import { revalidatePath } from 'next/cache';

export async function addTimeLog(data: {
    date: string;
    hours: number;
    minutes: number;
    activity: string;
    project: string;
}) {
    try {
        await appendLog(data);
        revalidatePath('/'); // Refresh data on dashboard
        return { success: true };
    } catch (error) {
        console.error('Error adding log:', error);
        return { success: false, error: 'Failed to add log' };
    }
}

export async function getTodayRecords() {
    try {
        const logs = await getAllLogs(); // Fetch all and filter, or just use getTodayLogs() if optimized
        // Since getTodayLogs logic was "fetch all and map", let's use getAllLogs and filter here mostly to be consistent
        // Actually getTodayLogs in lib already filters by today's date string.

        // However, for the dashboard, we might want to see TODAY'S records.
        // Let's refine getTodayLogs in lib or just use it.
        // The lib version uses server time.
        // Safer to fetch latest N or all and let client or this action filter based on specific date if needed.
        // For now, let's use the lib's getTodayLogs but be aware of timezone.

        // Better: Fetch ALL from lib (reversed) and return them. Client can filter visualization if needed, 
        // BUT user asked "que solo aparezcan los de ese mismo dia".
        // So filtering server side is better for "Today's" view.

        // Let's implement robust filtering here if needed.
        // For simplicity, we'll trust the lib's simple date match for now.
        const all = await getAllLogs();
        const today = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const todayLogs = all.filter(l => l.date === today);
        return { data: todayLogs, success: true };
    } catch (error) {
        console.error('Error fetching logs:', error);
        return { data: [], success: false, error: 'Failed to fetch logs' };
    }
}

export async function updateTimeLog(rowNumber: number, data: Partial<WorkLog>) {
    try {
        await updateLog(rowNumber, data);
        revalidatePath('/');
        return { success: true };
    } catch (error) {
        console.error('Error updating log:', error);
        return { success: false, error: 'Failed to update log' };
    }
}

export async function deleteTimeLog(rowNumber: number) {
    try {
        await deleteLog(rowNumber);
        revalidatePath('/');
        return { success: true };
    } catch (error) {
        console.error('Error deleting log:', error);
        return { success: false, error: 'Failed to delete log' };
    }
}
export async function getUniqueProjects() {
    try {
        const projects = await getProjects();
        return { data: projects, success: true };
    } catch (error) {
        console.error('Error fetching projects:', error);
        return { data: [], success: false, error: 'Failed to fetch projects' };
    }
}
