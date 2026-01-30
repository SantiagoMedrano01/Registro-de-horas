"use client";

import React, { useState, useEffect, useRef } from "react";
import { Clock, Play, Square, Pencil, Trash2, Check, X, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { addTimeLog, deleteTimeLog, updateTimeLog } from "@/app/actions";
import { WorkLog } from "@/lib/googleSheets";
import { useRouter } from "next/navigation";

const getProjectColor = (project: string) => {
    const colors: Record<string, string> = {
        "Escuela UGC": "bg-blue-500",
        "Pickup Playa": "bg-amber-500",
        "Negocios Saludables": "bg-emerald-500",
        "Flexirent": "bg-rose-500",
        "Assistify": "bg-cyan-500",
        "AssistifyBot": "bg-cyan-600",
        "Dash Neg Sal": "bg-indigo-500",
        "Crm Neg Sal": "bg-violet-500",
        "Planilla Neg sal": "bg-purple-500",
        "plan exito neg sal": "bg-fuchsia-500",
        "fin Neg sal": "bg-pink-500",
        "default": "bg-slate-500"
    };
    return colors[project] || colors["default"];
};


function formatTime(seconds: number): string {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

function formatDuration(hours: number, minutes: number): string {
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
}


interface TimeTrackerProps {
    initialLogs: WorkLog[];
    availableProjects: string[]; // <-- New prop
}

export default function TimeTracker({ initialLogs, availableProjects }: TimeTrackerProps) {
    const router = useRouter();
    const [isRunning, setIsRunning] = useState(false);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [selectedProject, setSelectedProject] = useState<string>("");
    const [activity, setActivity] = useState("");
    const [logs, setLogs] = useState<WorkLog[]>(initialLogs);

    // Refs para manejar el tiempo real
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number | null>(null);

    useEffect(() => {
        setLogs(initialLogs);
    }, [initialLogs]);

    // Lógica principal corregida
    useEffect(() => {
        if (isRunning) {
            // Calculamos la base: tiempo actual menos lo que ya había corrido
            startTimeRef.current = Date.now() - (elapsedTime * 1000);

            timerRef.current = setInterval(() => {
                if (startTimeRef.current) {
                    const totalMs = Date.now() - startTimeRef.current;
                    setElapsedTime(Math.floor(totalMs / 1000));
                }
            }, 100); // Frecuencia más alta para fluidez, pero el cálculo es absoluto
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isRunning]);

    const handleStartStop = async () => {
        if (isRunning) {
            setIsRunning(false);
            if (elapsedTime > 0 && selectedProject) {
                const hours = Math.floor(elapsedTime / 3600);
                const minutes = Math.floor((elapsedTime % 3600) / 60);

                const today = new Date().toLocaleDateString('es-ES', {
                    day: '2-digit', month: '2-digit', year: 'numeric'
                });

                const result = await addTimeLog({
                    date: today,
                    hours: hours,
                    minutes: minutes,
                    activity: activity || "Sin descripción",
                    project: selectedProject,
                });

                if (result.success) {
                    setElapsedTime(0);
                    setActivity("");
                    router.refresh();
                } else {
                    alert("Error al guardar.");
                }
            }
        } else {
            if (!selectedProject) return;
            setIsRunning(true);
        }
    };

    // --- Resto de lógica de edición/borrado ---
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editForm, setEditForm] = useState<Partial<WorkLog>>({});
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);


    const openDeleteDialog = (rowNumber: number) => {
        setPendingDeleteId(rowNumber);
        setDeleteDialogOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (pendingDeleteId === null) return;
        setIsDeleting(true);
        const previousLogs = [...logs];
        setLogs(logs.filter(l => l.rowNumber !== pendingDeleteId));
        const result = await deleteTimeLog(pendingDeleteId);
        if (!result.success) setLogs(previousLogs);
        else router.refresh();
        setIsDeleting(false);
        setDeleteDialogOpen(false);
    };

    const handleEdit = (log: WorkLog) => {
        setEditingId(log.rowNumber);
        setEditForm({ ...log });
    };

    const handleSaveEdit = async (rowNumber: number) => {
        const previousLogs = [...logs];
        setLogs(logs.map(l => l.rowNumber === rowNumber ? { ...l, ...editForm } as WorkLog : l));
        const result = await updateTimeLog(rowNumber, editForm);
        if (result.success) {
            setEditingId(null);
            router.refresh();
        } else {
            setLogs(previousLogs);
            alert("Error al actualizar.");
        }
    };

    const totalMinutes = logs.reduce((acc, log) => acc + (log.hours * 60) + log.minutes, 0);
    const totalDurationString = formatDuration(Math.floor(totalMinutes / 60), totalMinutes % 60);

    return (
        <main className="min-h-screen bg-background">
            <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
                <header className="mb-8">
                    <div className="flex items-center gap-3">
                        <Clock className="h-7 w-7 text-foreground" />
                        <h1 className="text-2xl font-semibold tracking-tight text-foreground">TimeTrack</h1>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">Registro de tiempo profesional</p>
                </header>

                <section className="mb-8 rounded-lg border border-border bg-card p-6 shadow-sm">
                    <div className="mb-6 flex items-center justify-center">
                        <span className="font-mono text-5xl font-bold tracking-tight text-foreground sm:text-6xl">
                            {formatTime(elapsedTime)}
                        </span>
                    </div>

                    <div className="flex flex-col gap-4 sm:flex-row">
                        <Select value={selectedProject} onValueChange={setSelectedProject}>
                            <SelectTrigger className="w-full sm:w-48">
                                <SelectValue placeholder="Proyecto" />
                            </SelectTrigger>
                            <SelectContent>
                                {availableProjects.map((p) => (
                                    <SelectItem key={p} value={p}>

                                        <div className="flex items-center gap-2">
                                            <div className={`h-2.5 w-2.5 rounded-full ${getProjectColor(p)}`} />
                                            <span>{p}</span>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Input
                            value={activity}
                            onChange={(e) => setActivity(e.target.value)}
                            placeholder="¿En qué estás trabajando?"
                            className="flex-1"
                        />

                        <Button
                            onClick={handleStartStop}
                            disabled={!selectedProject && !isRunning}
                            className={`h-9 w-full sm:w-auto ${isRunning ? "bg-destructive hover:bg-destructive/90" : "bg-green-600 hover:bg-green-700"} text-white`}
                        >
                            {isRunning ? <><Square className="mr-2 h-4 w-4 fill-current" />Detener</> : <><Play className="mr-2 h-4 w-4 fill-current" />Iniciar</>}
                        </Button>


                    </div>
                </section>

                <section>
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-medium text-foreground">Hoy</h2>
                        <span className="text-sm text-muted-foreground">Total: {totalDurationString}</span>
                    </div>

                    <div className="flex flex-col gap-3">
                        {logs.length === 0 ? (
                            <div className="rounded-lg border border-border bg-card p-8 text-center">
                                <Clock className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
                                <p className="text-sm text-muted-foreground">No hay registros hoy</p>
                            </div>
                        ) : (
                            logs.map((log) => (
                                <div key={log.rowNumber} className="group flex items-center gap-4 rounded-lg border border-border bg-card p-4 shadow-sm hover:shadow-md">
                                    <div className={`h-3 w-3 shrink-0 rounded-full ${getProjectColor(log.project)}`} />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium text-foreground">{log.project}</p>
                                        {editingId === log.rowNumber ? (
                                            <div className="mt-1 flex flex-col gap-2">
                                                <Input value={editForm.activity || ""} onChange={(e) => setEditForm({ ...editForm, activity: e.target.value })} className="h-7 text-sm" />
                                                <div className="flex gap-2">
                                                    <Input type="number" value={editForm.hours} onChange={(e) => setEditForm({ ...editForm, hours: Number(e.target.value) })} className="h-7 w-16 text-sm" />
                                                    <Input type="number" value={editForm.minutes} onChange={(e) => setEditForm({ ...editForm, minutes: Number(e.target.value) })} className="h-7 w-16 text-sm" />
                                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleSaveEdit(log.rowNumber)}><Check className="h-3.5 w-3.5 text-green-600" /></Button>
                                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingId(null)}><X className="h-3.5 w-3.5 text-muted-foreground" /></Button>
                                                </div>
                                            </div>
                                        ) : (
                                            <p className="truncate text-sm text-muted-foreground">{log.activity || "Sin descripción"}</p>
                                        )}
                                    </div>
                                    <span className="font-mono text-sm font-medium text-foreground">{formatDuration(log.hours, log.minutes)}</span>
                                    <div className={`flex items-center gap-1 ${editingId === log.rowNumber ? 'hidden' : 'opacity-0 group-hover:opacity-100'}`}>
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(log)}><Pencil className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive" onClick={() => openDeleteDialog(log.rowNumber)}><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>

            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Eliminar registro</DialogTitle>
                        <DialogDescription>¿Estás seguro? Esta acción no se puede deshacer.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
                        <Button variant="destructive" onClick={handleConfirmDelete} disabled={isDeleting}>{isDeleting ? "Eliminando..." : "Eliminar"}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </main>
    );
}