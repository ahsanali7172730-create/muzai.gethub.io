import React, { useState, useEffect } from 'react';
import type { ScheduleItem } from '../types';

const SCHEDULE_STORAGE_KEY = 'muzamilpro96_schedules';

const ScheduleView: React.FC = () => {
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [task, setTask] = useState('');
  const [time, setTime] = useState('');

  useEffect(() => {
    try {
      const savedSchedules = localStorage.getItem(SCHEDULE_STORAGE_KEY);
      if (savedSchedules) {
        setSchedules(JSON.parse(savedSchedules));
      }
    } catch (e) {
      console.error("Failed to load schedules from localStorage", e);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedules));
    } catch (e) {
      console.error("Failed to save schedules to localStorage", e);
    }
  }, [schedules]);

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (task.trim() && time) {
      const newSchedule: ScheduleItem = {
        id: new Date().toISOString(),
        task: task.trim(),
        time,
      };
      setSchedules(prevSchedules => [...prevSchedules, newSchedule]);
      setTask('');
      setTime('');
    }
  };

  const handleDeleteSchedule = (id: string) => {
    setSchedules(prevSchedules => prevSchedules.filter(schedule => schedule.id !== id));
  };

  const sortedSchedules = [...schedules].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="flex flex-col h-full gap-4">
      <h2 className="text-lg font-semibold text-center">Time Schedule</h2>
      <form onSubmit={handleAddSchedule} className="flex flex-col sm:flex-row gap-2 p-2 bg-ai-dark-secondary rounded-lg">
        <input
          type="text"
          value={task}
          onChange={e => setTask(e.target.value)}
          placeholder="Task description..."
          className="flex-grow bg-ai-dark-tertiary text-ai-text-primary placeholder-ai-text-secondary focus:outline-none px-4 py-2 rounded-md"
          required
        />
        <input
          type="time"
          value={time}
          onChange={e => setTime(e.target.value)}
          className="bg-ai-dark-tertiary text-ai-text-primary focus:outline-none px-4 py-2 rounded-md"
          required
        />
        <button type="submit" className="px-4 py-2 bg-ai-accent text-white font-bold rounded-md hover:bg-ai-accent-hover transition-all duration-150 ease-in-out border-b-4 border-blue-700 active:border-b-0 active:translate-y-1">
          Add
        </button>
      </form>

      <div className="flex-1 bg-ai-dark-secondary rounded-lg p-4 overflow-y-auto">
        {sortedSchedules.length === 0 ? (
          <p className="text-ai-text-secondary text-center">No schedules added yet.</p>
        ) : (
          <ul className="space-y-3">
            {sortedSchedules.map(schedule => (
              <li key={schedule.id} className="flex items-center justify-between p-3 bg-ai-dark-tertiary rounded-md">
                <div className="flex items-center gap-4">
                  <span className="font-mono text-lg text-ai-accent">{schedule.time}</span>
                  <span className="text-ai-text-primary">{schedule.task}</span>
                </div>
                <button
                  onClick={() => handleDeleteSchedule(schedule.id)}
                  className="text-red-500 hover:text-red-400 transition-transform duration-100 ease-in-out active:scale-90"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default ScheduleView;