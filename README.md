# Volunteering App

# Instructions

## Pre-Setup

1. Install Node.js on your computer 
    - You can look up a tutorial for this.
    - 
**(IMPORTANT, NONE OF THIS WORKS WITHOUT DOCKER)**.
2. Install Docker Desktop on your computer

## Setup
3.  Run "**setup.bat**", it'll launch a windows terminal with spinning bar indicating that all dependencies are being installed.
    - **The terminal will close on its own when installation is done**.
4. Once the installation is finished, the whole stack should begin running automatically.

## Launching & Restarting
- The process of launching & restarting elements of the stack is completely handled via Docker/Docker Desktop.
- Upon opening up the software you should see a container by the name of "volunteer-app", this is where all elements of the stack live.
- For more detail, a Docker Desktop tutorial would be better suited but every part of the stack is respectively named.

## Process Of Committing Changes

**You cannot push changes directly to main**
   - You have to:
       1. Create a new branch
       2. Commit all changes to that branch
       3. Make a pull request
       4. Request (at least) one collaborator to review your pull request (essentially they have to make sure your code works on their end as well)
           - **For reviewers:** You'll have to clone the specific branch to make sure it works on your end (You can look up how to do this or ask in the chat)
       5. Once the collaborator has reviewed the the pull request and has it working on their end, they can approve the request 
       6. Now you can merge the request with main!


