#!/usr/bin/env bash
set -euo pipefail

# Usage: ./scripts/deploy.sh PROJECT_ID REGION
PROJECT_ID=${1:-YOUR_GCP_PROJECT}
REGION=${2:-europe-west1}
SERVICE_NAME=malovani-backend
IMAGE=gcr.io/${PROJECT_ID}/${SERVICE_NAME}

if [ "$PROJECT_ID" = "YOUR_GCP_PROJECT" ]; then
  echo "Please pass your GCP project id: ./scripts/deploy.sh my-project europe-west1"
  exit 1
fi

# Build and push the container image
gcloud builds submit --tag ${IMAGE}

# Deploy to Cloud Run
gcloud run deploy ${SERVICE_NAME} \
  --image ${IMAGE} \
  --platform managed \
  --region ${REGION} \
  --allow-unauthenticated \
  --set-env-vars MODEL_PROVIDER=mock

echo "Deployed ${SERVICE_NAME} to Cloud Run in project ${PROJECT_ID} (${REGION})."

echo "To configure Drive upload or model provider, set up Secret Manager and update Cloud Run service variables as documented in README-backend.md"
