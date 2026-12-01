document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const activityCards = new Map();

  function updateActivityCard(activityName) {
    const activityCard = activityCards.get(activityName);
    if (!activityCard) {
      return;
    }

    activityCard.participantList.replaceChildren();
    activityCard.participants.forEach((participant) => {
      const listItem = document.createElement("li");

      const participantName = document.createElement("span");
      participantName.className = "participant-name";
      participantName.textContent = participant;

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "delete-participant";
      deleteButton.textContent = "🗑";
      deleteButton.setAttribute("aria-label", `Unregister ${participant}`);
      deleteButton.title = `Unregister ${participant}`;
      deleteButton.addEventListener("click", async () => {
        try {
          const response = await fetch(
            `/activities/${encodeURIComponent(activityName)}/unregister?email=${encodeURIComponent(participant)}`,
            { method: "DELETE" }
          );
          const result = await response.json();

          if (response.ok) {
            activityCard.participants = activityCard.participants.filter(
              (email) => email !== participant
            );
            updateActivityCard(activityName);
            messageDiv.textContent = result.message;
            messageDiv.className = "success";
          } else {
            messageDiv.textContent = result.detail || "An error occurred";
            messageDiv.className = "error";
          }

          messageDiv.classList.remove("hidden");
          setTimeout(() => {
            messageDiv.classList.add("hidden");
          }, 5000);
        } catch (error) {
          messageDiv.textContent = "Failed to unregister participant.";
          messageDiv.className = "error";
          messageDiv.classList.remove("hidden");
          console.error("Error unregistering participant:", error);
        }
      });

      listItem.append(participantName, deleteButton);
      activityCard.participantList.appendChild(listItem);
    });

    const hasParticipants = activityCard.participants.length > 0;
    activityCard.participantList.classList.toggle("hidden", !hasParticipants);
    activityCard.emptyState.classList.toggle("hidden", hasParticipants);
    activityCard.spotsLeft.textContent = `${
      activityCard.maxParticipants - activityCard.participants.length
    } spots left`;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> <span class="spots-left">${spotsLeft} spots left</span></p>
          <div class="activity-participants">
            <h5>Participants</h5>
            <ul class="participant-list"></ul>
            <p class="participants-empty">No participants yet.</p>
          </div>
        `;

        const cardData = {
          participants: [...details.participants],
          maxParticipants: details.max_participants,
          participantList: activityCard.querySelector(".participant-list"),
          emptyState: activityCard.querySelector(".participants-empty"),
          spotsLeft: activityCard.querySelector(".spots-left"),
        };
        activityCards.set(name, cardData);
        updateActivityCard(name);

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        const activityCard = activityCards.get(activity);
        if (activityCard && !activityCard.participants.includes(email)) {
          activityCard.participants.push(email);
          updateActivityCard(activity);
        }
        signupForm.reset();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
