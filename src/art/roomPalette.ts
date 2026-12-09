import type { DayPeriod } from '../lib/time';

export interface RoomPalette {
  wallTop: string;
  wallBottom: string;
  floor: string;
  plank: string;
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  water: string;
  treeA: string;
  treeB: string;
  lampShade: string;
}

export const ROOM_PALETTE: Record<DayPeriod, RoomPalette> = {
  morning: {
    wallTop: '#F8EFE4',
    wallBottom: '#EFE2D2',
    floor: '#DEC2A2',
    plank: '#D1B28E',
    skyTop: '#FCE8BF',
    skyBottom: '#F7D9A8',
    hillFar: '#9DB0BE',
    hillNear: '#7FA38B',
    water: '#A8CBE0',
    treeA: '#D5984C',
    treeB: '#E2B45A',
    lampShade: '#FAF4EA',
  },
  afternoon: {
    wallTop: '#F6F0E6',
    wallBottom: '#ECE4D6',
    floor: '#DEC5A7',
    plank: '#D0B493',
    skyTop: '#BFE0F5',
    skyBottom: '#E6F4FC',
    hillFar: '#99B2C9',
    hillNear: '#7AA689',
    water: '#9EC8E4',
    treeA: '#6D9B78',
    treeB: '#86B18F',
    lampShade: '#FAF6EE',
  },
  evening: {
    wallTop: '#EAE1D7',
    wallBottom: '#DDD2C6',
    floor: '#C8AD8F',
    plank: '#B99C7D',
    skyTop: '#4A5C88',
    skyBottom: '#8C7EA8',
    hillFar: '#525E82',
    hillNear: '#475D57',
    water: '#66759E',
    treeA: '#546E5E',
    treeB: '#9B7B58',
    lampShade: '#FAE2AD',
  },
  night: {
    wallTop: '#333136',
    wallBottom: '#29282C',
    floor: '#4A3D32',
    plank: '#3F3329',
    skyTop: '#1D253E',
    skyBottom: '#2F3B60',
    hillFar: '#27314F',
    hillNear: '#273A39',
    water: '#2F3E61',
    treeA: '#31473E',
    treeB: '#3D4F45',
    lampShade: '#F8DC9F',
  },
};
