import {
  Activity, AlertCircle, ArrowDown, ArrowDownLeft, ArrowDownRight, ArrowLeft,
  ArrowRight, ArrowUp, ArrowUpDown, Bell, Brain, Calendar, Check, ChevronDown,
  ChevronRight, Clock, Database, Dumbbell, Eye, Fingerprint, Heart, Hourglass,
  LayoutGrid, Maximize2, Menu, Minus, Pencil, Plus, RefreshCw, RotateCcw, Save,
  Search, SearchX, ShieldCheck, Smartphone, Star, Stethoscope, Trash2, Wind, X,
  createIcons,
} from 'lucide';

const icons = {
  Activity, AlertCircle, ArrowDown, ArrowDownLeft, ArrowDownRight, ArrowLeft,
  ArrowRight, ArrowUp, ArrowUpDown, Bell, Brain, Calendar, Check, ChevronDown,
  ChevronRight, Clock, Database, Dumbbell, Eye, Fingerprint, Heart, Hourglass,
  LayoutGrid, Maximize2, Menu, Minus, Pencil, Plus, RefreshCw, RotateCcw, Save,
  Search, SearchX, ShieldCheck, Smartphone, Star, Stethoscope, Trash2, Wind, X,
};

export function renderIcons() {
  createIcons({ icons });
}
