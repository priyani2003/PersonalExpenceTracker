
import React, { useEffect, useState, useCallback } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';

import { useSQLiteContext } from 'expo-sqlite';

import {
  addExpense,
  getFilteredExpenses,
  updateExpense,
  deleteExpense,
  getFilteredTotal,
} from '../db/database';

// Expense categories
const CATEGORIES = ['Food', 'Transport', 'Bills', 'Other'];

const FILTER_OPTIONS = ['All', ...CATEGORIES];

type Expense = {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
};

export default function ExpenseTrackerScreen() {
  const db = useSQLiteContext();

  // List and summary state
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);

  // Form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');

  // Filter and search state
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Load filtered data from SQLite
  const loadData = useCallback(async () => {
    try {
      const data = await getFilteredExpenses(
        db,
        selectedFilter,
        searchQuery
      );

      const sum = await getFilteredTotal(
        db,
        selectedFilter,
        searchQuery
      );

      setExpenses(data);
      setTotal(sum);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Could not load expenses.');
    }
  }, [db, selectedFilter, searchQuery]);

  // Reload when filter or search changes
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset form
  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setCategory('Food');
  };

  // Add or update an expense
  const handleSave = async () => {
    const parsedAmount = parseFloat(amount);

    if (
      !title.trim() ||
      !amount.trim() ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0
    ) {
      Alert.alert(
        'Invalid Input',
        'Please enter a valid title and amount.'
      );
      return;
    }

    try {
      if (editingId !== null) {
        await updateExpense(
          db,
          editingId,
          title.trim(),
          parsedAmount,
          category
        );
      } else {
        await addExpense(
          db,
          title.trim(),
          parsedAmount,
          category
        );
      }

      resetForm();
      await loadData();
    } catch (error) {
      Alert.alert('Error', 'Could not save the expense.');
      console.error(error);
    }
  };

  // Populate the form when tapping an expense card
  const handleStartEdit = (item: Expense) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(item.amount.toString());
    setCategory(item.category);
  };

  // Delete an expense
  const handleDelete = async (id: number) => {
    try {
      await deleteExpense(db, id);

      if (editingId === id) {
        resetForm();
      }

      await loadData();
    } catch (error) {
      Alert.alert('Error', 'Could not delete the expense.');
      console.error(error);
    }
  };

  return (
    <View style={styles.container}>

      {/* App Title */}
      <Text style={styles.headerTitle}>
        Expense Tracker
      </Text>

      {/* Total Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          {selectedFilter === 'All'
            ? 'Total Spent'
            : `${selectedFilter} Total`}
        </Text>

        <Text style={styles.summaryAmount}>
          Rs. {total.toFixed(2)}
        </Text>
      </View>

      {/* Add / Edit Form */}
      <View style={styles.form}>
        <Text style={styles.formTitle}>
          {editingId !== null ? 'Edit Expense' : 'New Expense'}
        </Text>

        {/* Expense Title */}
        <TextInput
          style={styles.input}
          placeholder="Expense title (Lunch)"
          placeholderTextColor="#7B8492"
          value={title}
          onChangeText={setTitle}
        />

        {/* Expense Amount */}
        <TextInput
          style={styles.input}
          placeholder="Amount (450)"
          placeholderTextColor="#7B8492"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />

        {/* Category Selector */}
        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.chip,
                category === cat && styles.chipActive,
              ]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[
                  styles.chipText,
                  category === cat && styles.chipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Save and Cancel Buttons */}
        <View style={styles.formButtonRow}>
          <TouchableOpacity
            style={[
              styles.addButton,
              editingId !== null && styles.updateButton,
            ]}
            onPress={handleSave}
          >
            <Text style={styles.addButtonText}>
              {editingId !== null
                ? 'Update Expense'
                : '+ Add Expense'}
            </Text>
          </TouchableOpacity>

          {editingId !== null && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={resetForm}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Search Bar */}
      <TextInput
        style={styles.searchInput}
        placeholder="Search expenses by title..."
        placeholderTextColor="#7B8492"
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Category Filter Bar */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {FILTER_OPTIONS.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterChip,
                selectedFilter === filter &&
                  styles.filterChipActive,
              ]}
              onPress={() => setSelectedFilter(filter)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedFilter === filter &&
                    styles.filterChipTextActive,
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Expense List */}
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No matching expenses found.
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.card,
              editingId === item.id && styles.cardEditing,
            ]}
            onPress={() => handleStartEdit(item)}
            activeOpacity={0.7}
          >
            <View style={styles.cardLeft}>
              <Text style={styles.cardTitle}>
                {item.title}
              </Text>

              <Text style={styles.cardMeta}>
                {item.category} • {item.date}
              </Text>
            </View>

            <View style={styles.cardRight}>
              <Text style={styles.cardAmount}>
                Rs. {item.amount.toFixed(2)}
              </Text>

              <TouchableOpacity
                onPress={() => handleDelete(item.id)}
              >
                <Text style={styles.deleteText}>
                  Delete
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F5FA',
    padding: 15,
    paddingTop: 45,
  },

  // App Title
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#202C42',
    marginBottom: 12,
  },

  // Summary Card
  summaryCard: {
    backgroundColor: '#202C42',
    padding: 18,
    borderRadius: 10,
    marginBottom: 15,
  },

  summaryLabel: {
    color: '#D7DCE5',
    fontSize: 13,
  },

  summaryAmount: {
    color: 'white',
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 5,
  },

  // Form
  form: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },

  formTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#202C42',
  },

  // Input Fields
  input: {
    borderWidth: 1,
    borderColor: '#D5DAE3',
    borderRadius: 7,
    paddingHorizontal: 10,
    height: 42,
    fontSize: 13,
    color: '#202C42',
    backgroundColor: 'white',
    marginBottom: 9,
  },

  // Category Selector
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginVertical: 5,
  },

  chip: {
    backgroundColor: '#E9EDF3',
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 20,
  },

  chipActive: {
    backgroundColor: '#2864E8',
  },

  chipText: {
    color: '#566174',
    fontSize: 12,
  },

  chipTextActive: {
    color: 'white',
  },

  // Buttons
  formButtonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },

  addButton: {
    flex: 1,
    backgroundColor: '#2864E8',
    padding: 12,
    borderRadius: 7,
    alignItems: 'center',
  },

  updateButton: {
    backgroundColor: '#07966F',
  },

  addButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },

  cancelButton: {
    backgroundColor: '#E9EDF3',
    padding: 12,
    borderRadius: 7,
  },

  cancelButtonText: {
    color: '#333',
  },

  // Search Field
  searchInput: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#D5DAE3',
    borderRadius: 8,
    height: 42,
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#202C42',
    marginBottom: 10,
  },

  // Category Filters
  filterContainer: {
    marginBottom: 10,
  },

  filterChip: {
    backgroundColor: '#E9EDF3',
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 20,
    marginRight: 7,
  },

  filterChipActive: {
    backgroundColor: '#202C42',
  },

  filterChipText: {
    color: '#566174',
    fontSize: 12,
  },

  filterChipTextActive: {
    color: 'white',
  },

  // Empty List
  emptyText: {
    textAlign: 'center',
    color: '#7B8492',
    marginTop: 25,
  },

  // Expense Card
  card: {
    backgroundColor: 'white',
    padding: 13,
    borderRadius: 9,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E7EAF0',
  },

  cardEditing: {
    borderColor: '#07966F',
    borderWidth: 2,
  },

  cardLeft: {
    flex: 1,
    marginRight: 8,
  },

  cardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#202C42',
  },

  cardMeta: {
    color: '#7B8492',
    fontSize: 11,
    marginTop: 5,
  },

  cardRight: {
    alignItems: 'flex-end',
  },

  cardAmount: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#202C42',
  },

  deleteText: {
    color: '#D9534F',
    fontSize: 12,
    marginTop: 7,
  },
});

