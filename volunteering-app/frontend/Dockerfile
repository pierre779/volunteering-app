
FROM node:22-alpine

# setting working directory
WORKDIR /app   

COPY package*.json ./

RUN npm install

# copy react source code
COPY . . 

EXPOSE 5173

# host 0.0.0.0 allows connections from outside this container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]  
