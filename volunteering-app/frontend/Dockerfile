
FROM node:22-alpine

# setting working directory
WORKDIR /app   

COPY package*.json ./

#   The 'ci' means installing dependencies based on the package-lock file, 
#   which should keep versions consistent between ppl pulling the repo.
RUN npm ci

# copy react source code
COPY . . 

EXPOSE 5173

# host 0.0.0.0 allows connections from outside this container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]  
