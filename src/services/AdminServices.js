import apiClient from "./services"; // axios instance with baseURL set
import axios from "axios";

export default {
  // Fetch all books (Admin only)
  getBooks() {
    return apiClient.get("/admin/books")
      .catch(error => {
        console.error("Error fetching books:", error.response?.status, error.response?.data?.message || error.message);
        throw new Error(`Failed to fetch books: ${error.message}`);
      });
  },

  // Fetch all genres
  getGenres() {
    return apiClient.get("/genres").catch(error => {
      console.error("Error fetching genres:", error.response?.data?.message || error.message);
      throw error;
    });
  },

  // Add a new book (with genres)
  addBook(bookData) {
    return apiClient.post("/admin/books", bookData).catch(error => {
      console.error("Error adding book:", error.response?.data?.message || error.message);
      throw error;
    });
  },

  // Edit a book (including genre updates)
  editBook(bookId, updatedBookData) {
    return apiClient.put(`/admin/books/${bookId}`, updatedBookData).catch(error => {
      console.error("Error editing book:", error.response?.data?.message || error.message);
      throw error;
    });
  },



  // ========== GENRE MANAGEMENT METHODS ==========

  addGenre(genreData) {
    return apiClient.post("/genres", genreData)
      .catch(error => {
        console.error("Error adding genre:", error.response?.data?.message || error.message);
        throw error;
      });
  },
  updateGenre(id, genreData) {
    return apiClient.put(`/genres/${id}`, genreData);
  },

  deleteGenre(id) {
    return apiClient.delete(`/genres/${id}`);
  },

  addAuthor(data) {
    return apiClient.post("/admin/authors", data);
  },
  getAuthors() {
    return apiClient.get("/admin/authors");
  },
  updateAuthor(id, data) {
    return apiClient.put(`/admin/authors/${id}`, data);
  },
  deleteAuthor(id) {
    return apiClient.delete(`/admin/authors/${id}`);
  },

};
