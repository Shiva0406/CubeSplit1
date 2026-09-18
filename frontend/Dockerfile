# ============================================================
# STAGE 1: BUILD REACT APPLICATION
# ============================================================

# Node is required to build the React/Vite application.
FROM node:22-alpine AS builder


# Working directory inside the container.
WORKDIR /app


# Copy package files first.
COPY package*.json ./


# Install exact dependencies from package-lock.json.
RUN npm ci


# Copy the React source code.
COPY . .


# Build the production React application.
#
# Vite reads VITE_API_BASE_URL during this build.
RUN npm run build



# ============================================================
# STAGE 2: NGINX
# ============================================================

# Use Nginx to serve the compiled React application.
FROM nginx:alpine


# Remove Nginx's default website.
RUN rm -rf /usr/share/nginx/html/*


# Copy React's production files from Stage 1.
COPY --from=builder /app/dist /usr/share/nginx/html


# Copy our custom Nginx configuration.
COPY nginx.conf /etc/nginx/nginx.conf


# Nginx listens on port 80.
EXPOSE 80


# Keep Nginx running in the foreground.
CMD ["nginx", "-g", "daemon off;"]