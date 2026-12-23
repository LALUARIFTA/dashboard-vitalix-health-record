import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController,
  Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip,
} from 'chart.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const vitalixChartPlugin = {
  id: 'vitalixChartPlugin',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea, tooltip } = chart;
    if (!chartArea) return;

    // 1. Vertical Crosshair on Hover (only for cartesian charts)
    if (tooltip && tooltip._active && tooltip._active.length && chart.scales && chart.scales.x && chart.scales.y) {
      const activePoint = tooltip._active[0].element;
      if (activePoint) {
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.moveTo(activePoint.x, chartArea.top);
        ctx.lineTo(activePoint.x, chartArea.bottom);
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = 'rgba(79, 70, 229, 0.45)';
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Peak Hollow Circle & "3.62%" Label on Main Analytics Pill Bar Chart
    if (chart.canvas && chart.canvas.id === 'analyticsPillChart') {
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data || !meta.data.length) return;
      const peakIdx = chart.config._peakIndex ?? 5;
      const bar = meta.data[peakIdx];
      if (!bar) return;

      const peakVal = chart.config._peakLabel || '3.62%';
      ctx.save();
      // White hollow ring inside top of highlighted Indigo pill bar
      ctx.beginPath();
      ctx.arc(bar.x, bar.y + 8, 4.5, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.fillStyle = '#4F46E5';
      ctx.fill();
      ctx.stroke();

      // Crisp floating label right above peak bar
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'center';
      ctx.fillText(peakVal, bar.x, bar.y - 8);
      ctx.restore();
    }

    // 3. Glowing Dots on Top of Weekly Lollipop Chart
    if (chart.canvas && chart.canvas.id === 'weeklyLollipopChart') {
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data) return;
      ctx.save();
      meta.data.forEach((bar, idx) => {
        const isPeak = idx === 3; // Wednesday peak
        // Soft outer glow
        ctx.beginPath();
        ctx.arc(bar.x, bar.y, isPeak ? 8.5 : 7, 0, Math.PI * 2);
        ctx.fillStyle = isPeak ? 'rgba(79, 70, 229, 0.22)' : 'rgba(245, 158, 11, 0.22)';
        ctx.fill();

        // Solid vibrant head
        ctx.beginPath();
        ctx.arc(bar.x, bar.y, isPeak ? 5 : 4.2, 0, Math.PI * 2);
        ctx.fillStyle = isPeak ? '#4F46E5' : '#F59E0B';
        ctx.fill();
      });
      ctx.restore();
    }
  }
};

Chart.register(
  ArcElement, BarController, BarElement, CategoryScale, DoughnutController,
  Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip,
  vitalixChartPlugin,
);
if (reducedMotion) Chart.defaults.animation = false;

export function createAnalyticsChart(canvas, { values, labels, fullLabels, peakIdx, peakPct }, tab, onBarSelect) {
  const bgColors = values.map((_, i) => {
    if (i === peakIdx) return '#4F46E5'; // Signature Highlighted Peak Bar (Royal Indigo)
    if (i === values.length - 2) return '#F59E0B'; // Secondary Accent Highlight Bar (Amber Gold)
    return '#1E293B'; // Crisp Obsidian Slate matching Reference Charcoal Bars
  });

  const hoverColors = values.map((_, i) => {
    if (i === peakIdx) return '#4338CA';
    if (i === values.length - 2) return '#D97706';
    return '#4F46E5';
  });

  const config = {
    type: 'bar',
    _peakIndex: peakIdx,
    _peakLabel: peakPct,
    data: {
      labels: labels,
      datasets: [{
        label: tab,
        data: values,
        backgroundColor: bgColors,
        hoverBackgroundColor: hoverColors,
        borderRadius: 999,
        borderSkipped: false,
        barPercentage: 0.72,
        categoryPercentage: 0.85,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: reducedMotion ? false : { duration: 550, easing: 'easeOutQuart' },
      layout: {
        padding: { top: 24, right: 6, left: 0, bottom: 0 }
      },
      onClick: (_event, elements) => {
        if (elements.length) {
          const index = elements[0].index;
          onBarSelect(index, fullLabels[index]);
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0F172A',
          titleColor: '#FFFFFF',
          bodyColor: '#E2E8F0',
          padding: 12,
          cornerRadius: 12,
          displayColors: true,
          callbacks: {
            title: (items) => fullLabels[items[0].dataIndex] || items[0].label,
            label: (ctx) => {
              const pct = (ctx.raw * 3.55).toFixed(2);
              return ` Indeks ${tab}: ${ctx.raw}% (Kontribusi ${pct}%)`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#64748B',
            font: { size: 10.5, weight: '600', family: 'Plus Jakarta Sans' },
            autoSkip: false,
            maxRotation: 0,
          }
        },
        y: {
          min: 0,
          max: Math.max(1.25, Math.ceil((Math.max(...values) + 0.15) * 10) / 10),
          border: { display: false },
          grid: {
            color: 'rgba(203, 213, 225, 0.35)',
            drawTicks: false,
          },
          ticks: {
            stepSize: 0.4,
            color: '#94A3B8',
            font: { size: 10, weight: '500', family: 'Plus Jakarta Sans' },
            callback: (v) => v === 0 ? '0.0%' : v.toFixed(1) + '%'
          }
        }
      }
    }
  };

  return new Chart(canvas, config);
}

export function createWeeklyChart(canvas, pts, boost, onDaySelect) {
  return new Chart(canvas, {
    type: 'bar',
    data: {
      labels: pts.map(p => p.day),
      datasets: [{
        label: 'Skor Aktivitas',
        data: pts.map(p => Math.min(100, p.value + boost)),
        backgroundColor: 'rgba(148, 163, 184, 0.32)',
        hoverBackgroundColor: 'rgba(79, 70, 229, 0.55)',
        barThickness: 2.5,
        borderRadius: 99,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 14, bottom: 0 } },
      onClick: (_event, elements) => {
        if (elements.length) {
          const point = pts[elements[0].index];
          onDaySelect(point.day, Math.min(100, point.value + boost));
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0F172A',
          padding: 9,
          cornerRadius: 10,
          callbacks: {
            label: (ctx) => ` Aktivitas: ${ctx.raw} poin`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#475569',
            font: { size: 10.5, weight: '700', family: 'Plus Jakarta Sans' }
          }
        },
        y: {
          display: false,
          min: 0,
          max: 110,
        }
      }
    }
  });
}

export function createModuleChart(canvas, recs, mod, onRecordSelect) {
  const ctx = canvas.getContext('2d');
  const labels = recs.map(r => r.title.length > 18 ? r.title.slice(0, 18) + '…' : r.title);
  const values = recs.map(r => Number(r.value) || 0);

  if (mod.chartType === 'doughnut') {
    return new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels.length ? labels : ['Kosong'],
        datasets: [{
          label: mod.title,
          data: values.length ? values : [1],
          backgroundColor: ['#4F46E5', '#0F172A', '#F59E0B', '#10B981', '#818CF8', '#EC4899'],
          borderWidth: 3,
          borderColor: '#F4F6FA',
          hoverOffset: 8,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'right',
            labels: { usePointStyle: true, padding: 14, font: { size: 11, weight: '600', family: 'Plus Jakarta Sans' } }
          },
          tooltip: {
            backgroundColor: '#0F172A',
            padding: 12,
            cornerRadius: 12,
            callbacks: {
              label: (c) => ` ${c.label}: ${c.raw} ${mod.defaultUnit}`
            }
          }
        }
      }
    });
  }

  const gradient = ctx.createLinearGradient(0, 0, 0, 230);
  gradient.addColorStop(0, 'rgba(79, 70, 229, 0.28)');
  gradient.addColorStop(1, 'rgba(79, 70, 229, 0.01)');

  return new Chart(ctx, {
    type: mod.chartType === 'bar' ? 'bar' : 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: `Nilai (${mod.defaultUnit})`,
          data: values,
          backgroundColor: mod.chartType === 'bar' ? values.map((_, i) => i === 0 ? '#4F46E5' : '#1E293B') : gradient,
          borderColor: '#4F46E5',
          borderWidth: mod.chartType === 'bar' ? 0 : 2.5,
          borderRadius: mod.chartType === 'bar' ? 14 : 0,
          fill: mod.chartType === 'line',
          tension: 0.4,
          pointBackgroundColor: '#FFFFFF',
          pointBorderColor: '#4F46E5',
          pointBorderWidth: 2.5,
          pointRadius: 4.5,
          pointHoverRadius: 7,
        },
        {
          label: 'Target Klinis',
          data: values.map(v => Number((v * 0.92).toFixed(1))),
          type: 'line',
          borderColor: '#F59E0B',
          borderDash: [5, 5],
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.35,
          fill: false,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick: (_event, elements) => {
        if (elements.length) onRecordSelect(recs[elements[0].index].id);
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          align: 'end',
          labels: { usePointStyle: true, boxWidth: 8, font: { size: 11, weight: '600', family: 'Plus Jakarta Sans' } }
        },
        tooltip: {
          backgroundColor: '#0F172A',
          padding: 12,
          cornerRadius: 12,
        }
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: '#64748B', font: { size: 11, weight: '600' } }
        },
        y: {
          border: { display: false },
          grid: { color: 'rgba(203, 213, 225, 0.35)' },
          ticks: { color: '#94A3B8', font: { size: 10.5 } }
        }
      }
    }
  });
}

// Fast Partial Table Re-render (keeps focus smooth while searching/sorting)
