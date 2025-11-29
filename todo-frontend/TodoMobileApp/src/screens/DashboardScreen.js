import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  TextInput,
  Modal,
  SafeAreaView,
  RefreshControl,
  Dimensions,
  StatusBar,
  ScrollView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { todoAPI, metaAPI } from '../services/api';
import TodoItem from '../components/TodoItem';

const { width } = Dimensions.get('window');

const PRIORITIES = [
  { value: 'high', label: 'High', color: '#ef4444', icon: 'arrow-up' },
  { value: 'medium', label: 'Medium', color: '#f59e0b', icon: 'remove' },
  { value: 'low', label: 'Low', color: '#3b82f6', icon: 'arrow-down' },
  { value: 'none', label: 'None', color: '#9ca3af', icon: 'remove-outline' },
];

const CATEGORIES = [
  { name: 'Work', icon: 'briefcase', color: '#3b82f6' },
  { name: 'Personal', icon: 'person', color: '#8b5cf6' },
  { name: 'Shopping', icon: 'cart', color: '#10b981' },
  { name: 'Health', icon: 'fitness', color: '#ef4444' },
  { name: 'Finance', icon: 'wallet', color: '#f59e0b' },
  { name: 'Other', icon: 'ellipsis-horizontal', color: '#6b7280' },
];

const FILTER_OPTIONS = [
  { key: 'all', label: 'All', icon: 'apps' },
  { key: 'pending', label: 'Pending', icon: 'time' },
  { key: 'completed', label: 'Done', icon: 'checkmark-circle' },
  { key: 'overdue', label: 'Overdue', icon: 'alert-circle' },
];

const DashboardScreen = () => {
  const [todos, setTodos] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'none',
    category: 'Other',
    due_date: null,
    subtasks: [],
  });
  const [newSubtask, setNewSubtask] = useState('');

  useEffect(() => {
    loadTodos();
    loadStats();
  }, []);

  const loadTodos = async (filters = {}) => {
    try {
      setLoading(true);
      const data = await todoAPI.getTodos(filters);
      setTodos(data || []);
    } catch (error) {
      console.error('Error loading todos:', error);
      setTodos([]);
      Alert.alert('Error', 'Failed to load todos');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const statsData = await todoAPI.getStats();
      setStats(statsData);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadTodos(), loadStats()]);
    setRefreshing(false);
  }, []);

  // Apply filters
  const applyFilters = useCallback(() => {
    const filters = {};
    
    if (activeFilter === 'pending') filters.status = 'pending';
    else if (activeFilter === 'completed') filters.status = 'completed';
    else if (activeFilter === 'overdue') filters.due = 'overdue';
    
    if (selectedPriorityFilter) filters.priority = selectedPriorityFilter;
    if (selectedCategoryFilter) filters.category = selectedCategoryFilter;
    if (searchQuery.trim()) filters.search = searchQuery.trim();
    
    loadTodos(filters);
  }, [activeFilter, selectedPriorityFilter, selectedCategoryFilter, searchQuery]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      applyFilters();
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [activeFilter, selectedPriorityFilter, selectedCategoryFilter, searchQuery]);

  const clearFilters = () => {
    setActiveFilter('all');
    setSelectedPriorityFilter(null);
    setSelectedCategoryFilter(null);
    setSearchQuery('');
  };

  const handleCreateTodo = () => {
    setEditingTodo(null);
    setFormData({
      title: '',
      description: '',
      priority: 'none',
      category: 'Other',
      due_date: null,
      subtasks: [],
    });
    setNewSubtask('');
    setModalVisible(true);
  };

  const handleEditTodo = (todo) => {
    setEditingTodo(todo);
    setFormData({
      title: todo.title,
      description: todo.description || '',
      priority: todo.priority || 'none',
      category: todo.category || 'Other',
      due_date: todo.due_date || null,
      subtasks: todo.subtasks || [],
    });
    setNewSubtask('');
    setModalVisible(true);
  };

  const handleAddSubtask = () => {
    if (!newSubtask.trim()) return;
    setFormData(prev => ({
      ...prev,
      subtasks: [...prev.subtasks, { id: `sub_${Date.now()}`, title: newSubtask.trim(), completed: false }],
    }));
    setNewSubtask('');
  };

  const handleRemoveSubtask = (index) => {
    setFormData(prev => ({
      ...prev,
      subtasks: prev.subtasks.filter((_, i) => i !== index),
    }));
  };

  const handleSaveTodo = async () => {
    if (!formData.title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    try {
      const todoData = {
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        category: formData.category,
        due_date: formData.due_date,
        subtasks: formData.subtasks,
      };

      if (editingTodo) {
        todoData.completed = editingTodo.completed;
        const updated = await todoAPI.updateTodo(editingTodo.id, todoData);
        setTodos(prev => prev.map(todo => (todo.id === editingTodo.id ? updated : todo)));
      } else {
        const newTodo = await todoAPI.createTodo(todoData);
        setTodos(prev => [newTodo, ...prev]);
      }

      setModalVisible(false);
      loadStats();
    } catch (error) {
      console.error('Error saving todo:', error);
      Alert.alert('Error', 'Failed to save todo');
    }
  };

  const handleToggleTodo = async (todoId) => {
    if (!todoId) {
      console.error('Invalid todoId:', todoId);
      return;
    }
    
    // Find current todo from state
    const currentTodo = todos.find(t => t.id === todoId);
    if (!currentTodo) {
      console.error('Todo not found:', todoId);
      return;
    }
    
    try {
      const updated = await todoAPI.updateTodo(todoId, {
        completed: !currentTodo.completed,
      });
      setTodos(prev => prev.map(t => (t.id === todoId ? updated : t)));
      loadStats();
    } catch (error) {
      console.error('Error updating todo:', error);
      Alert.alert('Error', 'Failed to update todo');
    }
  };

  const handleSubtaskToggle = async (todoId, subtaskId, completed) => {
    if (!todoId) {
      console.error('Invalid todoId for subtask:', todoId);
      return;
    }
    
    // Find current todo from state
    const currentTodo = todos.find(t => t.id === todoId);
    if (!currentTodo || !currentTodo.subtasks) {
      console.error('Todo or subtasks not found:', todoId);
      return;
    }
    
    const updatedSubtasks = currentTodo.subtasks.map(st => 
      st.id === subtaskId ? { ...st, completed } : st
    );
    
    try {
      const updated = await todoAPI.updateTodo(todoId, { subtasks: updatedSubtasks });
      setTodos(prev => prev.map(t => (t.id === todoId ? updated : t)));
    } catch (error) {
      console.error('Error updating subtask:', error);
      Alert.alert('Error', 'Failed to update subtask');
    }
  };

  const handleDeleteTodo = async (todoId) => {
    Alert.alert('Delete Todo', 'Are you sure you want to delete this todo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await todoAPI.deleteTodo(todoId);
            setTodos(prev => prev.filter(todo => todo.id !== todoId));
            loadStats();
          } catch (error) {
            console.error('Error deleting todo:', error);
            Alert.alert('Error', 'Failed to delete todo');
          }
        },
      },
    ]);
  };

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Morning';
    if (hour < 17) return 'Afternoon';
    return 'Evening';
  };

  // Calculate display stats
  const displayStats = stats || {
    total: todos.length,
    completed: todos.filter(t => t.completed).length,
    pending: todos.filter(t => !t.completed).length,
    overdue: 0,
    high_priority: 0,
  };

  const completionRate = displayStats.total > 0 
    ? ((displayStats.completed / displayStats.total) * 100).toFixed(0) 
    : 0;

  if (loading && todos.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.loadingGradient}>
          <Ionicons name="hourglass-outline" size={40} color="#fff" />
          <Text style={styles.loadingText}>Loading your tasks...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />
      
      {/* Header Section */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <SafeAreaView>
          <View style={styles.headerContent}>
            {/* Top Row */}
            <View style={styles.headerTopRow}>
              <View>
                <Text style={styles.greetingText}>Good {getTimeGreeting()} 👋</Text>
                <Text style={styles.headerTitle}>My Tasks</Text>
              </View>
              <TouchableOpacity style={styles.addButton} onPress={handleCreateTodo} activeOpacity={0.8}>
                <Ionicons name="add" size={28} color="#667eea" />
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color="rgba(255,255,255,0.7)" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search tasks..."
                placeholderTextColor="rgba(255,255,255,0.6)"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={20} color="rgba(255,255,255,0.7)" />
                </TouchableOpacity>
              )}
              <TouchableOpacity 
                style={[styles.filterToggle, showFilters && styles.filterToggleActive]} 
                onPress={() => setShowFilters(!showFilters)}
              >
                <Ionicons name="options" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Quick Stats */}
            <View style={styles.quickStats}>
              <View style={styles.quickStatItem}>
                <Text style={styles.quickStatValue}>{displayStats.total}</Text>
                <Text style={styles.quickStatLabel}>Total</Text>
              </View>
              <View style={styles.quickStatDivider} />
              <View style={styles.quickStatItem}>
                <Text style={styles.quickStatValue}>{displayStats.completed}</Text>
                <Text style={styles.quickStatLabel}>Done</Text>
              </View>
              <View style={styles.quickStatDivider} />
              <View style={styles.quickStatItem}>
                <Text style={[styles.quickStatValue, displayStats.overdue > 0 && styles.overdueValue]}>
                  {displayStats.overdue || 0}
                </Text>
                <Text style={styles.quickStatLabel}>Overdue</Text>
              </View>
              <View style={styles.quickStatDivider} />
              <View style={styles.quickStatItem}>
                <Text style={styles.quickStatValue}>{completionRate}%</Text>
                <Text style={styles.quickStatLabel}>Done</Text>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* Filter Chips */}
      <View style={styles.filterSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChips}>
          {FILTER_OPTIONS.map(filter => (
            <TouchableOpacity
              key={filter.key}
              style={[styles.filterChip, activeFilter === filter.key && styles.filterChipActive]}
              onPress={() => setActiveFilter(filter.key)}
            >
              <Ionicons 
                name={filter.icon} 
                size={14} 
                color={activeFilter === filter.key ? '#fff' : '#667eea'} 
              />
              <Text style={[styles.filterChipText, activeFilter === filter.key && styles.filterChipTextActive]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Advanced Filters Panel */}
      {showFilters && (
        <View style={styles.advancedFilters}>
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Priority:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterOptions}>
                {PRIORITIES.map(p => (
                  <TouchableOpacity
                    key={p.value}
                    style={[
                      styles.priorityFilterChip,
                      selectedPriorityFilter === p.value && { backgroundColor: p.color },
                    ]}
                    onPress={() => setSelectedPriorityFilter(
                      selectedPriorityFilter === p.value ? null : p.value
                    )}
                  >
                    <Text style={[
                      styles.priorityFilterText,
                      selectedPriorityFilter === p.value && { color: '#fff' },
                    ]}>
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
          
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Category:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterOptions}>
                {CATEGORIES.map(c => (
                  <TouchableOpacity
                    key={c.name}
                    style={[
                      styles.categoryFilterChip,
                      selectedCategoryFilter === c.name && { backgroundColor: c.color },
                    ]}
                    onPress={() => setSelectedCategoryFilter(
                      selectedCategoryFilter === c.name ? null : c.name
                    )}
                  >
                    <Ionicons 
                      name={c.icon} 
                      size={12} 
                      color={selectedCategoryFilter === c.name ? '#fff' : c.color} 
                    />
                    <Text style={[
                      styles.categoryFilterText,
                      selectedCategoryFilter === c.name && { color: '#fff' },
                    ]}>
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {(selectedPriorityFilter || selectedCategoryFilter) && (
            <TouchableOpacity style={styles.clearFiltersBtn} onPress={clearFilters}>
              <Ionicons name="close-circle" size={16} color="#667eea" />
              <Text style={styles.clearFiltersText}>Clear Filters</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Main Content */}
      <View style={styles.mainContent}>
        {todos.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrapper}>
              <LinearGradient colors={['#667eea', '#764ba2']} style={styles.emptyIconBg}>
                <Ionicons name="clipboard-outline" size={50} color="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.emptyTitle}>
              {searchQuery || activeFilter !== 'all' ? 'No Results' : 'No Tasks Yet!'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery || activeFilter !== 'all' 
                ? 'Try adjusting your filters or search query'
                : 'Start your productive day by adding your first task'
              }
            </Text>
            {!searchQuery && activeFilter === 'all' && (
              <TouchableOpacity style={styles.emptyAddButton} onPress={handleCreateTodo} activeOpacity={0.8}>
                <LinearGradient colors={['#667eea', '#764ba2']} style={styles.emptyAddButtonGradient}>
                  <Ionicons name="add-circle-outline" size={22} color="#fff" />
                  <Text style={styles.emptyAddButtonText}>Add Your First Task</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <FlatList
            data={todos}
            renderItem={({ item, index }) => {
              if (!item || !item.id) return null;
              return (
                <TodoItem
                  todo={item}
                  onToggle={() => handleToggleTodo(item.id)}
                  onEdit={() => handleEditTodo(item)}
                  onDelete={() => handleDeleteTodo(item.id)}
                  onSubtaskToggle={(subtaskId, completed) => handleSubtaskToggle(item.id, subtaskId, completed)}
                />
              );
            }}
            keyExtractor={(item, index) => item?.id ? String(item.id) : `todo-${index}`}
            style={styles.todoList}
            contentContainerStyle={styles.todoListContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl 
                refreshing={refreshing} 
                onRefresh={onRefresh}
                colors={['#667eea']}
              />
            }
          />
        )}
      </View>

      {/* Add/Edit Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient colors={['#667eea', '#764ba2']} style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingTodo ? '✏️ Edit Task' : '✨ New Task'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close-circle" size={28} color="#fff" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Title Input */}
              <Text style={styles.inputLabel}>Task Title *</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="create-outline" size={20} color="#667eea" style={styles.inputIcon} />
                <TextInput
                  style={styles.textInput}
                  placeholder="What do you need to do?"
                  placeholderTextColor="#a0aec0"
                  value={formData.title}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
                />
              </View>

              {/* Description Input */}
              <Text style={styles.inputLabel}>Description</Text>
              <View style={[styles.inputWrapper, styles.textAreaWrapper]}>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  placeholder="Add more details..."
                  placeholderTextColor="#a0aec0"
                  value={formData.description}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              {/* Priority Selection */}
              <Text style={styles.inputLabel}>Priority</Text>
              <View style={styles.priorityContainer}>
                {PRIORITIES.map(p => (
                  <TouchableOpacity
                    key={p.value}
                    style={[
                      styles.priorityOption,
                      formData.priority === p.value && { backgroundColor: p.color, borderColor: p.color },
                    ]}
                    onPress={() => setFormData(prev => ({ ...prev, priority: p.value }))}
                  >
                    <Ionicons 
                      name={p.icon} 
                      size={16} 
                      color={formData.priority === p.value ? '#fff' : p.color} 
                    />
                    <Text style={[
                      styles.priorityOptionText,
                      formData.priority === p.value && { color: '#fff' },
                    ]}>
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Category Selection */}
              <Text style={styles.inputLabel}>Category</Text>
              <View style={styles.categoryContainer}>
                {CATEGORIES.map(c => (
                  <TouchableOpacity
                    key={c.name}
                    style={[
                      styles.categoryOption,
                      formData.category === c.name && { backgroundColor: c.color, borderColor: c.color },
                    ]}
                    onPress={() => setFormData(prev => ({ ...prev, category: c.name }))}
                  >
                    <Ionicons 
                      name={c.icon} 
                      size={14} 
                      color={formData.category === c.name ? '#fff' : c.color} 
                    />
                    <Text style={[
                      styles.categoryOptionText,
                      formData.category === c.name && { color: '#fff' },
                    ]}>
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Subtasks */}
              <Text style={styles.inputLabel}>Subtasks</Text>
              <View style={styles.subtasksContainer}>
                {formData.subtasks.map((subtask, index) => (
                  <View key={subtask.id || index} style={styles.subtaskItem}>
                    <Ionicons name="checkbox-outline" size={18} color="#667eea" />
                    <Text style={styles.subtaskText}>{subtask.title}</Text>
                    <TouchableOpacity onPress={() => handleRemoveSubtask(index)}>
                      <Ionicons name="close-circle" size={20} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ))}
                <View style={styles.addSubtaskRow}>
                  <TextInput
                    style={styles.subtaskInput}
                    placeholder="Add a subtask..."
                    placeholderTextColor="#a0aec0"
                    value={newSubtask}
                    onChangeText={setNewSubtask}
                    onSubmitEditing={handleAddSubtask}
                  />
                  <TouchableOpacity style={styles.addSubtaskBtn} onPress={handleAddSubtask}>
                    <Ionicons name="add" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Save Button */}
              <TouchableOpacity style={styles.saveButton} onPress={handleSaveTodo} activeOpacity={0.8}>
                <LinearGradient colors={['#667eea', '#764ba2']} style={styles.saveButtonGradient}>
                  <Ionicons name={editingTodo ? "checkmark-done" : "add-circle"} size={22} color="#fff" />
                  <Text style={styles.saveButtonText}>{editingTodo ? 'Update Task' : 'Create Task'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f7fa',
  },
  loadingGradient: {
    padding: 40,
    borderRadius: 20,
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 15,
  },

  // Header
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  headerContent: {
    gap: 16,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greetingText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 2,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 15,
  },
  filterToggle: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  filterToggleActive: {
    backgroundColor: 'rgba(255,255,255,0.35)',
  },

  // Quick Stats
  quickStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    paddingVertical: 12,
  },
  quickStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  quickStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  overdueValue: {
    color: '#fca5a5',
  },
  quickStatLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: 2,
  },
  quickStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },

  // Filter Section
  filterSection: {
    paddingVertical: 12,
  },
  filterChips: {
    paddingHorizontal: 16,
    gap: 8,
    flexDirection: 'row',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#667eea',
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: '#667eea',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#667eea',
  },
  filterChipTextActive: {
    color: '#fff',
  },

  // Advanced Filters
  advancedFilters: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  filterRow: {
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
  },
  filterOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
  },
  priorityFilterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  categoryFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    gap: 4,
  },
  categoryFilterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  clearFiltersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 6,
  },
  clearFiltersText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#667eea',
  },

  // Main Content
  mainContent: {
    flex: 1,
  },

  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingBottom: 50,
  },
  emptyIconWrapper: {
    marginBottom: 25,
  },
  emptyIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2d3748',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#718096',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 25,
    maxWidth: 260,
  },
  emptyAddButton: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  emptyAddButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyAddButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },

  // Todo List
  todoList: {
    flex: 1,
  },
  todoListContent: {
    paddingBottom: 20,
    paddingTop: 8,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.2,
    shadowRadius: 25,
    elevation: 15,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalCloseBtn: {
    padding: 2,
  },
  modalBody: {
    padding: 20,
    paddingBottom: 40,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4a5568',
    marginBottom: 8,
  },
  inputWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  textAreaWrapper: {
    marginBottom: 16,
  },
  inputIcon: {
    position: 'absolute',
    left: 14,
    top: 14,
    zIndex: 1,
  },
  textInput: {
    backgroundColor: '#f7fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingLeft: 45,
    paddingRight: 15,
    paddingVertical: 12,
    fontSize: 15,
    color: '#2d3748',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
    paddingLeft: 15,
  },

  // Priority Selection
  priorityContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  priorityOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f7fafc',
    gap: 4,
  },
  priorityOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },

  // Category Selection
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    gap: 8,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f7fafc',
    gap: 6,
  },
  categoryOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },

  // Subtasks
  subtasksContainer: {
    marginBottom: 20,
  },
  subtaskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7fafc',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 8,
    gap: 10,
  },
  subtaskText: {
    flex: 1,
    fontSize: 14,
    color: '#4a5568',
  },
  addSubtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  subtaskInput: {
    flex: 1,
    backgroundColor: '#f7fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#2d3748',
  },
  addSubtaskBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#667eea',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Save Button
  saveButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 10,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default DashboardScreen;
