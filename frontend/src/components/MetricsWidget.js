import React, { useState, useEffect } from 'react';
import { metricsService } from '../services/metricsService';
import '../styles/MetricsWidget.css';
import { Activity, HardDrive, Wifi, Gauge } from 'lucide-react';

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
          <div className="metric-detail">{metrics.cpu?.cores} cores</div>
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
            <HardDrive size={20} />
            <span>Disk</span>
          </div>
          <div className="metric-value">{metrics.disk?.usedPercentage || 0}%</div>
          <div className="metric-detail">{(metrics.disk?.used / 1024 / 1024 / 1024).toFixed(1)}GB / {(metrics.disk?.total / 1024 / 1024 / 1024).toFixed(1)}GB</div>
        </div>

        <div className="metric-item">
          <div className="metric-header">
            <Wifi size={20} />
            <span>Network</span>
          </div>
          <div className="metric-value">{metrics.network?.ipv4}</div>
          <div className="metric-detail">{metrics.network?.hostname}</div>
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
