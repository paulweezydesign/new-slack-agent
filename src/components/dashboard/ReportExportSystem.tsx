// @ts-nocheck
'use client';

import { useState, useRef } from 'react';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';
import { useAnalyticsData } from '@/stores/dashboardStore';
import type { ReportConfiguration, ExportData } from '@/types/analytics';

interface ReportExportSystemProps {
  className?: string;
}

export function ReportExportSystem({ className = '' }: ReportExportSystemProps) {
  const { 
    analytics, 
    projectMetrics, 
    agentPerformanceMetrics, 
    clientSatisfactionMetrics, 
    financialMetrics,
    analyticsTimeRange 
  } = useAnalyticsData();

  const [exportFormat, setExportFormat] = useState<'pdf' | 'excel' | 'csv'>('pdf');
  const [reportType, setReportType] = useState<'executive' | 'project' | 'agent' | 'client' | 'financial'>('executive');
  const [isExporting, setIsExporting] = useState(false);
  const [scheduleConfig, setScheduleConfig] = useState({
    enabled: false,
    frequency: 'monthly' as 'daily' | 'weekly' | 'monthly' | 'quarterly',
    recipients: [''],
    time: '09:00',
  });

  const reportRef = useRef<HTMLDivElement>(null);

  // Report configurations
  const reportConfigs: Record<string, ReportConfiguration> = {
    executive: {
      id: 'executive-summary',
      name: 'Executive Summary Report',
      description: 'High-level overview of all key metrics and performance indicators',
      type: 'executive',
      format: exportFormat,
      recipients: [],
      filters: {
        dateRange: analyticsTimeRange,
      },
      sections: [
        { type: 'summary', title: 'Key Performance Indicators', config: {} },
        { type: 'chart', title: 'Revenue Trends', config: { chartType: 'line' } },
        { type: 'chart', title: 'Project Status Overview', config: { chartType: 'pie' } },
        { type: 'metrics', title: 'Agent Performance Summary', config: {} },
        { type: 'metrics', title: 'Client Satisfaction Overview', config: {} },
      ],
    },
    project: {
      id: 'project-analytics',
      name: 'Project Analytics Report',
      description: 'Detailed analysis of project performance, timelines, and budgets',
      type: 'project',
      format: exportFormat,
      recipients: [],
      filters: {
        dateRange: analyticsTimeRange,
      },
      sections: [
        { type: 'table', title: 'Project Performance Summary', config: {} },
        { type: 'chart', title: 'Budget Utilization', config: { chartType: 'bar' } },
        { type: 'chart', title: 'Timeline Performance', config: { chartType: 'line' } },
        { type: 'metrics', title: 'Quality Metrics', config: {} },
      ],
    },
    agent: {
      id: 'agent-performance',
      name: 'Agent Performance Report',
      description: 'Comprehensive analysis of agent productivity, quality, and efficiency',
      type: 'agent',
      format: exportFormat,
      recipients: [],
      filters: {
        dateRange: analyticsTimeRange,
      },
      sections: [
        { type: 'table', title: 'Agent Performance Summary', config: {} },
        { type: 'chart', title: 'Productivity Metrics', config: { chartType: 'bar' } },
        { type: 'chart', title: 'Quality Trends', config: { chartType: 'line' } },
        { type: 'metrics', title: 'Efficiency Analysis', config: {} },
      ],
    },
    client: {
      id: 'client-satisfaction',
      name: 'Client Satisfaction Report',
      description: 'Analysis of client satisfaction, NPS scores, and relationship health',
      type: 'client',
      format: exportFormat,
      recipients: [],
      filters: {
        dateRange: analyticsTimeRange,
      },
      sections: [
        { type: 'metrics', title: 'NPS Summary', config: {} },
        { type: 'chart', title: 'Satisfaction Trends', config: { chartType: 'line' } },
        { type: 'table', title: 'Client Feedback Analysis', config: {} },
        { type: 'metrics', title: 'Relationship Health', config: {} },
      ],
    },
    financial: {
      id: 'financial-report',
      name: 'Financial Performance Report',
      description: 'Revenue, costs, profitability, and financial health analysis',
      type: 'financial',
      format: exportFormat,
      recipients: [],
      filters: {
        dateRange: analyticsTimeRange,
      },
      sections: [
        { type: 'metrics', title: 'Financial Summary', config: {} },
        { type: 'chart', title: 'Revenue vs Costs', config: { chartType: 'line' } },
        { type: 'chart', title: 'Profitability by Project', config: { chartType: 'bar' } },
        { type: 'table', title: 'Monthly Financial Breakdown', config: {} },
      ],
    },
  };

  // Generate PDF report
  const generatePDFReport = async (config: ReportConfiguration) => {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.width;
    const pageHeight = pdf.internal.pageSize.height;
    
    // Header
    pdf.setFontSize(20);
    pdf.text(config.name, 20, 30);
    
    pdf.setFontSize(12);
    pdf.text(`Generated: ${format(new Date(), 'MMMM dd, yyyy HH:mm')}`, 20, 45);
    pdf.text(`Period: ${format(analyticsTimeRange.start, 'MMM dd, yyyy')} - ${format(analyticsTimeRange.end, 'MMM dd, yyyy')}`, 20, 55);
    
    let yPosition = 70;
    
    // Executive Summary Section
    if (config.type === 'executive' && analytics) {
      pdf.setFontSize(16);
      pdf.text('Executive Summary', 20, yPosition);
      yPosition += 15;
      
      pdf.setFontSize(11);
      const summaryData = [
        ['Total Projects', analytics.summary.totalProjects.toString()],
        ['Active Projects', analytics.summary.activeProjects.toString()],
        ['Total Revenue', `$${analytics.summary.totalRevenue.toLocaleString()}`],
        ['Total Profit', `$${analytics.summary.totalProfit.toLocaleString()}`],
        ['Average Client Satisfaction', `${analytics.summary.averageClientSatisfaction}/5`],
        ['Average Project Success', `${analytics.summary.averageProjectSuccess}%`],
      ];
      
      summaryData.forEach(([label, value]) => {
        pdf.text(`${label}: ${value}`, 20, yPosition);
        yPosition += 8;
      });
    }
    
    // Project Metrics Section
    if ((config.type === 'project' || config.type === 'executive') && projectMetrics.length > 0) {
      yPosition += 10;
      pdf.setFontSize(16);
      pdf.text('Project Performance', 20, yPosition);
      yPosition += 15;
      
      pdf.setFontSize(10);
      const headers = ['Project', 'Status', 'Completion', 'Budget Used', 'Timeline'];
      let xPosition = 20;
      const colWidths = [35, 25, 20, 25, 25];
      
      headers.forEach((header, i) => {
        pdf.text(header, xPosition, yPosition);
        xPosition += colWidths[i];
      });
      yPosition += 8;
      
      projectMetrics.slice(0, 15).forEach(project => {
        if (yPosition > pageHeight - 30) {
          pdf.addPage();
          yPosition = 30;
        }
        
        xPosition = 20;
        const rowData = [
          project.name.substring(0, 20),
          project.status,
          `${project.timeline.completionPercentage}%`,
          `${project.budget.utilizationRate}%`,
          project.timeline.daysOverdue > 0 ? `${project.timeline.daysOverdue}d late` : 'On track'
        ];
        
        rowData.forEach((data, i) => {
          pdf.text(data, xPosition, yPosition);
          xPosition += colWidths[i];
        });
        yPosition += 7;
      });
    }
    
    // Agent Performance Section
    if ((config.type === 'agent' || config.type === 'executive') && agentPerformanceMetrics.length > 0) {
      yPosition += 15;
      if (yPosition > pageHeight - 60) {
        pdf.addPage();
        yPosition = 30;
      }
      
      pdf.setFontSize(16);
      pdf.text('Agent Performance', 20, yPosition);
      yPosition += 15;
      
      pdf.setFontSize(10);
      const agentHeaders = ['Agent', 'Type', 'Productivity', 'Quality', 'Utilization'];
      let xPos = 20;
      const agentColWidths = [30, 25, 20, 20, 20];
      
      agentHeaders.forEach((header, i) => {
        pdf.text(header, xPos, yPosition);
        xPos += agentColWidths[i];
      });
      yPosition += 8;
      
      agentPerformanceMetrics.slice(0, 15).forEach(agent => {
        if (yPosition > pageHeight - 30) {
          pdf.addPage();
          yPosition = 30;
        }
        
        xPos = 20;
        const agentRowData = [
          agent.name.substring(0, 18),
          agent.type.replace('-', ' '),
          agent.productivity.throughput.toString(),
          `${agent.quality.successRate}%`,
          `${agent.productivity.utilizationRate}%`
        ];
        
        agentRowData.forEach((data, i) => {
          pdf.text(data, xPos, yPosition);
          xPos += agentColWidths[i];
        });
        yPosition += 7;
      });
    }
    
    // Financial Summary Section
    if ((config.type === 'financial' || config.type === 'executive') && financialMetrics) {
      yPosition += 15;
      if (yPosition > pageHeight - 40) {
        pdf.addPage();
        yPosition = 30;
      }
      
      pdf.setFontSize(16);
      pdf.text('Financial Summary', 20, yPosition);
      yPosition += 15;
      
      pdf.setFontSize(11);
      const financialData = [
        ['Total Revenue', `$${financialMetrics.revenue.total.toLocaleString()}`],
        ['Total Costs', `$${financialMetrics.costs.total.toLocaleString()}`],
        ['Net Profit', `$${financialMetrics.profitability.netProfit.toLocaleString()}`],
        ['Gross Margin', `${financialMetrics.profitability.grossMargin.toFixed(1)}%`],
        ['Net Margin', `${financialMetrics.profitability.netMargin.toFixed(1)}%`],
        ['Collection Rate', `${financialMetrics.billing.collectionRate.toFixed(1)}%`],
      ];
      
      financialData.forEach(([label, value]) => {
        pdf.text(`${label}: ${value}`, 20, yPosition);
        yPosition += 8;
      });
    }
    
    // Footer
    const pageCount = pdf.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      pdf.setPage(i);
      pdf.setFontSize(8);
      pdf.text(`Page ${i} of ${pageCount}`, pageWidth - 30, pageHeight - 10);
    }
    
    return pdf;
  };

  // Generate Excel report
  const generateExcelReport = (config: ReportConfiguration) => {
    const workbook = XLSX.utils.book_new();
    
    // Executive Summary Sheet
    if (config.type === 'executive' && analytics) {
      const summaryData = [
        ['Metric', 'Value'],
        ['Total Projects', analytics.summary.totalProjects],
        ['Active Projects', analytics.summary.activeProjects],
        ['Completed Projects', analytics.summary.completedProjects],
        ['Total Agents', analytics.summary.totalAgents],
        ['Active Agents', analytics.summary.activeAgents],
        ['Total Revenue', analytics.summary.totalRevenue],
        ['Total Profit', analytics.summary.totalProfit],
        ['Average Project Success Rate', `${analytics.summary.averageProjectSuccess}%`],
        ['Average Client Satisfaction', `${analytics.summary.averageClientSatisfaction}/5`],
      ];
      
      const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(workbook, summarySheet, 'Executive Summary');
    }
    
    // Project Metrics Sheet
    if ((config.type === 'project' || config.type === 'executive') && projectMetrics.length > 0) {
      const projectData = [
        ['Project ID', 'Name', 'Status', 'Completion %', 'Budget Allocated', 'Budget Spent', 'Budget Utilization %', 'Days Overdue', 'Client Satisfaction']
      ];
      
      projectMetrics.forEach(project => {
        projectData.push([
          project.projectId,
          project.name,
          project.status,
          project.timeline.completionPercentage,
          project.budget.allocated,
          project.budget.spent,
          project.budget.utilizationRate,
          project.timeline.daysOverdue,
          project.quality.clientSatisfactionScore
        ]);
      });
      
      const projectSheet = XLSX.utils.aoa_to_sheet(projectData);
      XLSX.utils.book_append_sheet(workbook, projectSheet, 'Project Metrics');
    }
    
    // Agent Performance Sheet
    if ((config.type === 'agent' || config.type === 'executive') && agentPerformanceMetrics.length > 0) {
      const agentData = [
        ['Agent ID', 'Name', 'Type', 'Tasks Completed', 'Throughput', 'Success Rate %', 'Utilization %', 'Avg Completion Time', 'Quality Score']
      ];
      
      agentPerformanceMetrics.forEach(agent => {
        agentData.push([
          agent.agentId,
          agent.name,
          agent.type,
          agent.productivity.tasksCompleted,
          agent.productivity.throughput,
          agent.quality.successRate,
          agent.productivity.utilizationRate,
          agent.productivity.averageCompletionTime,
          agent.quality.clientFeedbackScore
        ]);
      });
      
      const agentSheet = XLSX.utils.aoa_to_sheet(agentData);
      XLSX.utils.book_append_sheet(workbook, agentSheet, 'Agent Performance');
    }
    
    // Client Satisfaction Sheet
    if ((config.type === 'client' || config.type === 'executive') && clientSatisfactionMetrics.length > 0) {
      const clientData = [
        ['Client Name', 'NPS Score', 'Overall Satisfaction', 'Health Score', 'Risk Level', 'Engagement Level', 'Total Feedback']
      ];
      
      clientSatisfactionMetrics.forEach(client => {
        clientData.push([
          client.clientName,
          client.nps.score,
          client.satisfaction.overall,
          client.relationship.healthScore,
          client.relationship.riskLevel,
          client.relationship.engagementLevel,
          client.feedback.totalFeedback
        ]);
      });
      
      const clientSheet = XLSX.utils.aoa_to_sheet(clientData);
      XLSX.utils.book_append_sheet(workbook, clientSheet, 'Client Satisfaction');
    }
    
    // Financial Metrics Sheet
    if ((config.type === 'financial' || config.type === 'executive') && financialMetrics) {
      const financialData = [
        ['Metric', 'Value'],
        ['Total Revenue', financialMetrics.revenue.total],
        ['Recurring Revenue', financialMetrics.revenue.recurring],
        ['One-time Revenue', financialMetrics.revenue.oneTime],
        ['Total Costs', financialMetrics.costs.total],
        ['Operational Costs', financialMetrics.costs.operational],
        ['Project Costs', financialMetrics.costs.projectSpecific],
        ['Gross Profit', financialMetrics.profitability.grossProfit],
        ['Net Profit', financialMetrics.profitability.netProfit],
        ['Gross Margin %', financialMetrics.profitability.grossMargin],
        ['Net Margin %', financialMetrics.profitability.netMargin],
        ['Total Billed', financialMetrics.billing.totalBilled],
        ['Total Collected', financialMetrics.billing.totalCollected],
        ['Outstanding', financialMetrics.billing.outstanding],
        ['Collection Rate %', financialMetrics.billing.collectionRate],
      ];
      
      const financialSheet = XLSX.utils.aoa_to_sheet(financialData);
      XLSX.utils.book_append_sheet(workbook, financialSheet, 'Financial Metrics');
    }
    
    return workbook;
  };

  // Generate CSV report
  const generateCSVReport = (config: ReportConfiguration) => {
    let csvContent = '';
    
    if (config.type === 'project' && projectMetrics.length > 0) {
      csvContent = 'Project ID,Name,Status,Completion %,Budget Allocated,Budget Spent,Budget Utilization %,Days Overdue\n';
      projectMetrics.forEach(project => {
        csvContent += `${project.projectId},"${project.name}",${project.status},${project.timeline.completionPercentage},${project.budget.allocated},${project.budget.spent},${project.budget.utilizationRate},${project.timeline.daysOverdue}\n`;
      });
    } else if (config.type === 'agent' && agentPerformanceMetrics.length > 0) {
      csvContent = 'Agent ID,Name,Type,Tasks Completed,Success Rate %,Utilization %\n';
      agentPerformanceMetrics.forEach(agent => {
        csvContent += `${agent.agentId},"${agent.name}",${agent.type},${agent.productivity.tasksCompleted},${agent.quality.successRate},${agent.productivity.utilizationRate}\n`;
      });
    }
    
    return csvContent;
  };

  // Handle export
  const handleExport = async () => {
    setIsExporting(true);
    
    try {
      const config = reportConfigs[reportType];
      const timestamp = format(new Date(), 'yyyy-MM-dd-HHmm');
      
      if (exportFormat === 'pdf') {
        const pdf = await generatePDFReport(config);
        pdf.save(`${config.name.replace(/\s+/g, '-').toLowerCase()}-${timestamp}.pdf`);
      } else if (exportFormat === 'excel') {
        const workbook = generateExcelReport(config);
        XLSX.writeFile(workbook, `${config.name.replace(/\s+/g, '-').toLowerCase()}-${timestamp}.xlsx`);
      } else if (exportFormat === 'csv') {
        const csvContent = generateCSVReport(config);
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${config.name.replace(/\s+/g, '-').toLowerCase()}-${timestamp}.csv`;
        link.click();
      }
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  // Handle schedule configuration
  const handleScheduleUpdate = async () => {
    if (scheduleConfig.enabled) {
      // In a real implementation, this would save the schedule to a backend service
      console.log('Schedule saved:', scheduleConfig);
      alert('Report schedule saved successfully!');
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Report Export System</h2>
      </div>

      {/* Export Configuration */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Export Configuration</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Report Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Report Type
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="executive">Executive Summary</option>
              <option value="project">Project Analytics</option>
              <option value="agent">Agent Performance</option>
              <option value="client">Client Satisfaction</option>
              <option value="financial">Financial Report</option>
            </select>
          </div>

          {/* Export Format */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Export Format
            </label>
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="pdf">PDF Report</option>
              <option value="excel">Excel Spreadsheet</option>
              <option value="csv">CSV Data</option>
            </select>
          </div>

          {/* Export Button */}
          <div className="flex items-end">
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Exporting...
                </div>
              ) : (
                <div className="flex items-center justify-center">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Export Report
                </div>
              )}
            </button>
          </div>
        </div>

        {/* Report Description */}
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Report Description</h4>
          <p className="text-sm text-gray-600">
            {reportConfigs[reportType]?.description}
          </p>
        </div>
      </div>

      {/* Scheduled Reports */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Scheduled Reports</h3>
        
        <div className="space-y-4">
          {/* Enable Schedule */}
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={scheduleConfig.enabled}
              onChange={(e) => setScheduleConfig(prev => ({ ...prev, enabled: e.target.checked }))}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label className="ml-2 text-sm font-medium text-gray-700">
              Enable automated report generation
            </label>
          </div>

          {scheduleConfig.enabled && (
            <>
              {/* Frequency */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Frequency
                  </label>
                  <select
                    value={scheduleConfig.frequency}
                    onChange={(e) => setScheduleConfig(prev => ({ ...prev, frequency: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Time
                  </label>
                  <input
                    type="time"
                    value={scheduleConfig.time}
                    onChange={(e) => setScheduleConfig(prev => ({ ...prev, time: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Recipients */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Recipients
                </label>
                <div className="space-y-2">
                  {scheduleConfig.recipients.map((email, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          const newRecipients = [...scheduleConfig.recipients];
                          newRecipients[index] = e.target.value;
                          setScheduleConfig(prev => ({ ...prev, recipients: newRecipients }));
                        }}
                        placeholder="email@example.com"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        onClick={() => {
                          const newRecipients = scheduleConfig.recipients.filter((_, i) => i !== index);
                          setScheduleConfig(prev => ({ ...prev, recipients: newRecipients }));
                        }}
                        className="px-3 py-2 text-red-600 hover:text-red-800"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => setScheduleConfig(prev => ({ ...prev, recipients: [...prev.recipients, ''] }))}
                    className="flex items-center px-3 py-2 text-blue-600 hover:text-blue-800"
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add Recipient
                  </button>
                </div>
              </div>

              {/* Save Schedule */}
              <div className="pt-4">
                <button
                  onClick={handleScheduleUpdate}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  Save Schedule
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Report Templates */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Available Report Templates</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(reportConfigs).map(([key, config]) => (
            <div key={key} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
              <h4 className="text-sm font-semibold text-gray-900 mb-2">{config.name}</h4>
              <p className="text-xs text-gray-600 mb-3">{config.description}</p>
              
              <div className="space-y-2">
                <div className="text-xs text-gray-500">
                  Sections: {config.sections.length}
                </div>
                <div className="flex flex-wrap gap-1">
                  {config.sections.map((section, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded"
                    >
                      {section.title}
                    </span>
                  ))}
                </div>
              </div>
              
              <button
                onClick={() => {
                  setReportType(key as any);
                  handleExport();
                }}
                className="mt-3 w-full px-3 py-1 text-xs bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
              >
                Quick Export
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Export History */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Exports</h3>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Report
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Format
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Generated
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {/* Mock data for export history */}
              {[
                { report: 'Executive Summary', format: 'PDF', date: new Date(), status: 'completed' },
                { report: 'Project Analytics', format: 'Excel', date: new Date(Date.now() - 86400000), status: 'completed' },
                { report: 'Agent Performance', format: 'CSV', date: new Date(Date.now() - 172800000), status: 'completed' },
              ].map((export_, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {export_.report}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {export_.format}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {format(export_.date, 'MMM dd, yyyy HH:mm')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                      {export_.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <button className="text-blue-600 hover:text-blue-800 mr-3">Download</button>
                    <button className="text-red-600 hover:text-red-800">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
