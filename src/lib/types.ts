export type Parent = 'father' | 'mother';
export type CareMode = 'parent' | 'daycare';
export type Caretaker = Parent | 'daycare';

export interface TimeOfDay {
  h: number;
  m: number;
}

export interface Action {
  date: Date;
  time: Date;
  summary: string;
  location?: string;
  notes?: string;
  actionRequired: boolean;
}

