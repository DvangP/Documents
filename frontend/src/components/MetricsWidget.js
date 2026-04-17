import React, { useState, useEffect } from 'react';
import { metricsService } from '../services/metricsService';
import '../styles/MetricsWidget.css';
import { Activity, HardDrive, Gauge, Thermometer, Network, Cpu, Database, Server } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export default function MetricsWidget() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const data = await metricsService.getAll();
        setMetrics(data);
        setError(null);
      } catch (err) {
        setError('Failed to fetch metrics');
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
    // Poll every 5 seconds so sampled values like CPU deltas and network throughput stay meaningful.
    const interval = setInterval(fetchMetrics, 5000);

    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="widget loading">Loading metrics...</div>;
  if (error) return <div className="widget error">{error}</div>;
  if (!metrics) return <div className="widget error">No metrics available</div>;

  return (
    <div className="widget metrics-widget">
      <h2>System Metrics</h2>
      <div className="metrics-grid">
        <div className="metric-item">
          <div className="metric-header">
            <Gauge size={20} />
            <span>CPU</span>
          </div>
          <div className="metric-value">{metrics.cpu?.usedPercentage || 0}%</div>
          <div className="metric-detail">{metrics.cpu?.cores} cores • load {metrics.cpu?.loadAverage?.['1m'] ?? 0}</div>
        </div>

        <div className="metric-item">
          <div className="metric-header">
            <Activity size={20} />
            <span>Memory</span>
          </div>
          <div className="metric-value">{metrics.memory?.usedPercentage || 0}%</div>
          <div className="metric-detail">{(metrics.memory?.used / 1024 / 1024 / 1024).toFixed(1)}GB / {(metrics.memory?.total / 1024 / 1024 / 1024).toFixed(1)}GB</div>
        </div>

        <div className="metric-item">
          <div className="metric-header">
            <Database size={20} />
            <span>Swap</span>
          </div>
          <div className="metric-value">{metrics.swap?.usedPercentage || 0}%</div>
          <div className="metric-detail">{formatBytes(metrics.swap?.used)} / {formatBytes(metrics.swap?.total)}</div>
        </div>

        <div className="metric-item">
          <div className="metric-header">
            <HardDrive size={20} />
            <span>Disk</span>
          </div>
          <div className="metric-value">{metrics.disk?.usedPercentage || 0}%</div>
          <div className="metric-detail">{(metrics.disk?.used / 1024 / 1024 / 1024).toFixed(1)}GB / {(metrics.disk?.total / 1024 / 1024 / 1024).toFixed(1)}GB</div>
        </div>

        <div className="metric-item">
          <div className="metric-header">
            <Server size={20} />
            <span>Inodes</span>
          </div>
          <div className="metric-value">{metrics.inodes?.usedPercentage || 0}%</div>
          <div className="metric-detail">{metrics.inodes?.used?.toLocaleString?.() || 0} / {metrics.inodes?.total?.toLocaleString?.() || 0}</div>
        </div>

        <div className="metric-item">
          <div className="metric-header">
            <Thermometer size={20} />
            <span>CPU Temp</span>
          </div>
          <div className="metric-value">{metrics.thermal?.packageCelsius ? `${Math.round(metrics.thermal.packageCelsius)}°C` : 'N/A'}</div>
          <div className="metric-detail">{metrics.thermal?.source || 'sensor unavailable'}</div>
        </div>

        <div className="metric-item">
          <div className="metric-header">
            <Network size={20} />
            <span>Network</span>
          </div>
          <div className="metric-value">{formatBytes(metrics.network?.rxBytesPerSecond || 0)}/s</div>
          <div className="metric-detail">up {formatBytes(metrics.network?.txBytesPerSecond || 0)}/s</div>
        </div>

        <div className="metric-item">
          <div className="metric-header">
            <Cpu size={20} />
            <span>Processes</span>
          </div>
          <div className="metric-value">{metrics.processes?.count || 0}</div>
          <div className="metric-detail">visible to backend runtime</div>
        </div>

        <div className="metric-item metric-item-wide">
          <div className="metric-header">
            <Cpu size={20} />
            <span>Per-Core CPU</span>
          </div>
          <div className="metric-core-list">
            {/* Render the most recent per-core sample collected by the backend. */}
            {(metrics.cpu?.perCore || []).map((core) => (
              <div key={core.core} className="metric-core-row">
                <span>Core {core.core}</span>
                <span>{core.usagePercentage}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="metric-item">
          <div className="metric-header">
            <span>⏱️</span>
            <span>Uptime</span>
          </div>
          <div className="metric-value">{Math.floor(metrics.uptime / 3600)}h</div>
          <div className="metric-detail">{Math.floor((metrics.uptime % 3600) / 60)}m {metrics.uptime % 60}s</div>
        </div>
      </div>
    </div>
  );
}
