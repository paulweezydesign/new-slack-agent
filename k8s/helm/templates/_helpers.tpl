{{/*
Expand the name of the chart.
*/}}
{{- define "dev-agency.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
We truncate at 63 chars because some Kubernetes name fields are limited to this (by the DNS naming spec).
If release name contains chart name it will be used as a full name.
*/}}
{{- define "dev-agency.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "dev-agency.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "dev-agency.labels" -}}
helm.sh/chart: {{ include "dev-agency.chart" . }}
{{ include "dev-agency.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "dev-agency.selectorLabels" -}}
app.kubernetes.io/name: {{ include "dev-agency.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
Create the name of the service account to use
*/}}
{{- define "dev-agency.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "dev-agency.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}

{{/*
Create the MongoDB connection string
*/}}
{{- define "dev-agency.mongodb.uri" -}}
{{- if .Values.mongodb.enabled }}
{{- printf "mongodb://%s:%s@%s-mongodb:%d/%s" .Values.mongodb.auth.username .Values.mongodb.auth.password (include "dev-agency.fullname" .) .Values.mongodb.service.port .Values.mongodb.auth.database }}
{{- else }}
{{- printf "mongodb://%s:%s@%s:%d/%s" .Values.database.username .Values.database.password .Values.database.host .Values.database.port .Values.database.name }}
{{- end }}
{{- end }}

{{/*
Create the Redis connection string
*/}}
{{- define "dev-agency.redis.uri" -}}
{{- if .Values.redis.enabled }}
{{- printf "redis://:%s@%s-redis-master:6379" .Values.redis.auth.password (include "dev-agency.fullname" .) }}
{{- else }}
{{- printf "redis://localhost:6379" }}
{{- end }}
{{- end }}