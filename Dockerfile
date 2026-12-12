FROM node:22-slim

WORKDIR /app

# Install dependencies first for layer caching
COPY package*.json ./
RUN npm ci

# Copy application source
COPY . .

# Vite build-time environment variables (set as Build Variables in Coolify)
ARG VITE_LOGIN_ID
ARG VITE_LOGIN_PASSWORD
ARG VITE_USER_NAME
ARG VITE_USER_ROLE
ENV VITE_LOGIN_ID=$VITE_LOGIN_ID
ENV VITE_LOGIN_PASSWORD=$VITE_LOGIN_PASSWORD
ENV VITE_USER_NAME=$VITE_USER_NAME
ENV VITE_USER_ROLE=$VITE_USER_ROLE

RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
ENV PORT=3001
ENV CRM_DATA_DIR=/var/PresumeData

RUN mkdir -p /var/PresumeData

EXPOSE 3001

CMD ["npm", "start"]
