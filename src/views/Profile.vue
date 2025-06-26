<template>
  <div class="profile-container">
    <h2 class="section-title">Your Profile</h2>

    <div v-if="isLoading" class="loading-container">Loading your profile...</div>
    <div v-else-if="errorMessage" class="error">{{ errorMessage }}</div>

    <div v-else-if="user" class="profile-content">
      <!-- User Info Section -->
      <div class="section user-info">
        <div class="info-pair">
          <span class="label">First Name:</span>
          <span class="value">{{ user.firstName }}</span>
        </div>
        <div class="info-pair">
          <span class="label">Last Name:</span>
          <span class="value">{{ user.lastName }}</span>
        </div>
        <div class="info-pair">
          <span class="label">Email:</span>
          <span class="value">{{ user.email }}</span>
        </div>
        <div class="info-pair">
          <span class="label">Joined On:</span>
          <span class="value">{{ formatDate(user.createdAt) }}</span>
        </div>
      </div>

      <!-- Genres Section -->
      <div class="section">
        <h3 class="section-title">Favorite Genres</h3>

        <ul v-if="userGenres.length" class="genres-list">
          <li v-for="genre in userGenres" :key="genre.genreId" class="genre-item">
            {{ genre.genreData.name }}
          </li>
        </ul>
        <div v-else class="no-results">No genres selected.</div>

        <!-- Genre Controls -->
        <div class="genre-controls">
  <label for="genre-select" class="genre-label">Add a Genre</label>
  <select
    id="genre-select"
    v-model="newGenreId"
    class="genre-select"
  >
    <option disabled value="">Select genre</option>
    <option
      v-for="genre in availableGenresToAdd"
      :key="genre.id"
      :value="genre.id"
    >
      {{ genre.name }}
    </option>
  </select>

  <button
    @click="addGenre"
    :disabled="!newGenreId"
    class="btn btn-primary"
  >
    Add Genre
  </button>
</div>


        <button
          @click="saveGenres"
          :disabled="isSaving || userGenres.length === 0"
          class="btn btn-primary save-btn"
        >
          {{ isSaving ? 'Saving...' : 'Save Changes' }}
        </button>

        <div v-if="saveMessage" class="success-message">{{ saveMessage }}</div>
      </div>
    </div>
  </div>
</template>


<script setup>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import UserServices from '../services/UserServices';

const user = ref(null);
const userGenres = ref([]);
const allGenres = ref([]);
const newGenreId = ref('');
const isLoading = ref(true);
const isSaving = ref(false);
const errorMessage = ref('');
const saveMessage = ref('');

async function loadProfile() {
  try {
    isLoading.value = true;
    errorMessage.value = '';

    const profileData = await UserServices.getUserProfile();
    user.value = profileData.user;

    const [userGenresResponse, allGenresResponse] = await Promise.all([
      axios.get(`http://localhost:3201/bookapi/userGenres/${user.value.email}`),
      axios.get('http://localhost:3201/bookapi/genres')
    ]);

    userGenres.value = filterDuplicates(userGenresResponse.data || []);
    allGenres.value = allGenresResponse.data || [];

  } catch (err) {
    console.error('Failed to load profile:', err);
    errorMessage.value = 'Failed to load profile data. Please try again.';
  } finally {
    isLoading.value = false;
  }
}

onMounted(loadProfile);

function formatDate(dateStr) {
  if (!dateStr) return 'Unknown';
  try {
    return new Date(dateStr).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return 'Invalid date';
  }
}

const availableGenresToAdd = computed(() => {
  const selectedIds = new Set(userGenres.value.map(g => g.genreId));
  return allGenres.value.filter(g => !selectedIds.has(g.id));
});

function addGenre() {
  if (!newGenreId.value) return;
  const genreToAdd = allGenres.value.find(g => g.id === newGenreId.value);
  if (!genreToAdd) return;

  // Add new genre with genreData for display
  userGenres.value.push({
    id: `temp-${Date.now()}-${genreToAdd.id}`,
    userEmail: user.value.email,
    genreId: genreToAdd.id,
    genreData: genreToAdd,
  });

  newGenreId.value = '';
}

function filterDuplicates(arr) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  return arr.filter(item => {
    if (!item || !item.genreId || seen.has(item.genreId)) return false;
    seen.add(item.genreId);
    return true;
  });
}

async function saveGenres() {
  if (!user.value?.email || userGenres.value.length === 0) return;

  isSaving.value = true;
  saveMessage.value = '';

  try {
    const genreIds = userGenres.value.map(g => g.genreId);

    await axios.post('http://localhost:3201/bookapi/userGenres', {
      email: user.value.email,
      selectedGenres: genreIds,
    });

    saveMessage.value = 'Genres updated successfully!';

    // Refresh genres from server to sync
    const userGenresResponse = await axios.get(`http://localhost:3201/bookapi/userGenres/${user.value.email}`);
    userGenres.value = filterDuplicates(userGenresResponse.data || []);

    // Clear message after 3 seconds
    setTimeout(() => {
      saveMessage.value = '';
    }, 3000);
  } catch (err) {
    console.error('Failed to save genres:', err);
    saveMessage.value = 'Failed to save genres. Please try again.';
  } finally {
    isSaving.value = false;
  }
}
</script>

<style scoped>
.profile-container {
  width: 95%;
  margin: 1rem auto;
  padding: 1.5rem;
  font-family: "Segoe UI", Arial, sans-serif;
  background-color: #fff;
  box-shadow: 0 0 8px rgba(0, 0, 0, 0.05);
  border-radius: 8px;
}

.section-title {
  font-size: 1.3rem;
  font-weight: 500;
  margin-bottom: 1rem;
  color: #000;
  border-bottom: 2px solid #0077c8;
  padding-bottom: 0.3rem;
}

.loading-container {
  text-align: center;
  color: #0077c8;
  font-size: 1rem;
  padding: 1rem 0;
}

.error {
  background-color: #fff0f0;
  color: #c33;
  border: 1px solid #f3cccc;
  text-align: center;
  padding: 1rem;
  border-radius: 6px;
  font-size: 0.95rem;
}

.success-message {
  background-color: #f0fff0;
  color: #2a7c2a;
  border: 1px solid #bfe7bf;
  margin-top: 1rem;
  padding: 0.75rem;
  text-align: center;
  border-radius: 6px;
  font-size: 0.95rem;
}

.section {
  margin-bottom: 2rem;
}

.user-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  row-gap: 1rem;
  column-gap: 2rem;
  background-color: #fafafa;
  padding: 1rem;
  border: 1px solid #eee;
  border-radius: 6px;
}

.info-pair {
  display: flex;
  flex-direction: column;
}

.label {
  font-weight: 600;
  color: #333;
  margin-bottom: 0.3rem;
}

.value {
  font-size: 0.95rem;
  color: #555;
}

.genres-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  list-style: none;
  padding: 0;
  margin-bottom: 1rem;
}

.genre-item {
  background-color: #f6f6f6;
  border: 1px solid #ddd;
  padding: 0.4rem 0.8rem;
  font-size: 0.9rem;
  border-radius: 20px;
  color: #333;
}

.genre-controls {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
  align-items: center;
}

.genre-select {
  padding: 0.5rem 0.8rem;
  border: 1.5px solid #223440;
  border-radius: 6px;
  font-size: 1rem;
  background-color: #fff;
  font-family: inherit;
}

.btn {
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.btn-primary {
  background-color: #0077c8;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #005fa3;
}

.save-btn {
  margin-top: 0.5rem;
}

.no-results {
  font-style: italic;
  color: #777;
  padding: 1rem 0;
  text-align: center;
}

@media (max-width: 600px) {
  .user-info {
    grid-template-columns: 1fr;
  }

  .genre-controls {
    flex-direction: column;
    align-items: stretch;
  }

  .genre-select,
  .btn-primary {
    width: 100%;
  }
}
</style>

