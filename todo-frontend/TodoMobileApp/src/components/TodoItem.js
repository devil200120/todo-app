import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const PRIORITY_COLORS = {
  high: { bg: '#fee2e2', border: '#ef4444', text: '#dc2626' },
  medium: { bg: '#fef3c7', border: '#f59e0b', text: '#d97706' },
  low: { bg: '#dbeafe', border: '#3b82f6', text: '#2563eb' },
  none: { bg: '#f3f4f6', border: '#9ca3af', text: '#6b7280' },
};

const CATEGORY_ICONS = {
  'Work': 'briefcase',
  'Personal': 'person',
  'Shopping': 'cart',
  'Health': 'fitness',
  'Finance': 'wallet',
  'Other': 'ellipsis-horizontal',
};

const TodoItem = ({ todo, onToggle, onEdit, onDelete, onSubtaskToggle }) => {
  const [scaleValue] = useState(new Animated.Value(1));
  const [expanded, setExpanded] = useState(false);

  const animatePress = () => {
    Animated.sequence([
      Animated.timing(scaleValue, {
        toValue: 0.98,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleValue, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleToggle = () => {
    animatePress();
    onToggle();
  };

  const priority = todo.priority || 'none';
  const priorityColors = PRIORITY_COLORS[priority];
  const category = todo.category || 'Other';
  const categoryIcon = CATEGORY_ICONS[category] || 'ellipsis-horizontal';
  const subtasks = todo.subtasks || [];
  const completedSubtasks = subtasks.filter(st => st.completed).length;
  
  // Format due date
  const formatDueDate = () => {
    if (!todo.due_date) return null;
    const due = new Date(todo.due_date);
    const now = new Date();
    const isOverdue = due < now && !todo.completed;
    const isToday = due.toDateString() === now.toDateString();
    const isTomorrow = due.toDateString() === new Date(now.getTime() + 86400000).toDateString();
    
    let text = '';
    if (isToday) text = 'Today';
    else if (isTomorrow) text = 'Tomorrow';
    else text = due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    
    return { text, isOverdue };
  };

  const dueInfo = formatDueDate();

  const getPriorityIndicatorColor = () => {
    if (todo.completed) return '#48bb78';
    return priorityColors.border;
  };

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: scaleValue }] }]}>
      <LinearGradient
        colors={todo.completed ? ['#f0fdf4', '#dcfce7'] : ['#ffffff', '#fafafa']}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <TouchableOpacity 
          activeOpacity={0.9} 
          onPress={() => subtasks.length > 0 && setExpanded(!expanded)}
        >
          <View style={styles.content}>
            {/* Checkbox */}
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={handleToggle}
              activeOpacity={0.7}
            >
              <Ionicons
                name={todo.completed ? 'checkmark-circle' : 'radio-button-off'}
                size={28}
                color={todo.completed ? '#48bb78' : '#cbd5e0'}
              />
            </TouchableOpacity>

            {/* Content */}
            <View style={styles.textContainer}>
              <View style={styles.titleRow}>
                <Text style={[styles.title, todo.completed && styles.completedTitle]} numberOfLines={2}>
                  {todo.title}
                </Text>
              </View>
              
              {/* Tags Row - Priority, Category, Due Date */}
              <View style={styles.tagsRow}>
                {/* Priority Badge */}
                {priority !== 'none' && (
                  <View style={[styles.badge, { backgroundColor: priorityColors.bg }]}>
                    <Ionicons 
                      name={priority === 'high' ? 'arrow-up' : priority === 'medium' ? 'remove' : 'arrow-down'} 
                      size={10} 
                      color={priorityColors.text} 
                    />
                    <Text style={[styles.badgeText, { color: priorityColors.text }]}>
                      {priority.charAt(0).toUpperCase() + priority.slice(1)}
                    </Text>
                  </View>
                )}
                
                {/* Category Badge */}
                <View style={styles.categoryBadge}>
                  <Ionicons name={categoryIcon} size={10} color="#6b7280" />
                  <Text style={styles.categoryText}>{category}</Text>
                </View>
                
                {/* Due Date Badge */}
                {dueInfo && (
                  <View style={[styles.dueBadge, dueInfo.isOverdue && styles.overdueBadge]}>
                    <Ionicons 
                      name="calendar-outline" 
                      size={10} 
                      color={dueInfo.isOverdue ? '#dc2626' : '#6b7280'} 
                    />
                    <Text style={[styles.dueText, dueInfo.isOverdue && styles.overdueText]}>
                      {dueInfo.text}
                    </Text>
                  </View>
                )}
              </View>
              
              {/* Description */}
              {todo.description && (
                <Text style={[styles.description, todo.completed && styles.completedDescription]} numberOfLines={2}>
                  {todo.description}
                </Text>
              )}
              
              {/* Subtasks Progress */}
              {subtasks.length > 0 && (
                <View style={styles.subtasksProgress}>
                  <View style={styles.progressBar}>
                    <View 
                      style={[
                        styles.progressFill, 
                        { width: `${(completedSubtasks / subtasks.length) * 100}%` }
                      ]} 
                    />
                  </View>
                  <Text style={styles.subtasksText}>
                    {completedSubtasks}/{subtasks.length} subtasks
                  </Text>
                  <Ionicons 
                    name={expanded ? 'chevron-up' : 'chevron-down'} 
                    size={14} 
                    color="#9ca3af" 
                  />
                </View>
              )}
            </View>

            {/* Actions */}
            <View style={styles.actionsContainer}>
              <TouchableOpacity
                style={[styles.actionButton, styles.editButton]}
                onPress={onEdit}
                activeOpacity={0.7}
              >
                <Ionicons name="pencil" size={16} color="#667eea" />
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.actionButton, styles.deleteButton]}
                onPress={onDelete}
                activeOpacity={0.7}
              >
                <Ionicons name="trash" size={16} color="#f56565" />
              </TouchableOpacity>
            </View>
          </View>
          
          {/* Expanded Subtasks */}
          {expanded && subtasks.length > 0 && (
            <View style={styles.subtasksList}>
              {subtasks.map((subtask, index) => (
                <TouchableOpacity 
                  key={subtask.id ? String(subtask.id) : `subtask-${index}`}
                  style={styles.subtaskItem}
                  onPress={() => onSubtaskToggle && onSubtaskToggle(subtask.id, !subtask.completed)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={subtask.completed ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={subtask.completed ? '#48bb78' : '#9ca3af'}
                  />
                  <Text style={[styles.subtaskTitle, subtask.completed && styles.subtaskCompleted]}>
                    {subtask.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </TouchableOpacity>

        {/* Priority Indicator */}
        <View style={[styles.priorityIndicator, { backgroundColor: getPriorityIndicatorColor() }]} />
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  gradient: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
  },
  checkboxContainer: {
    marginRight: 12,
    marginTop: 2,
  },
  textContainer: {
    flex: 1,
    marginRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
    lineHeight: 22,
  },
  completedTitle: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 6,
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    gap: 3,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#6b7280',
  },
  dueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    gap: 3,
  },
  overdueBadge: {
    backgroundColor: '#fee2e2',
  },
  dueText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#6b7280',
  },
  overdueText: {
    color: '#dc2626',
  },
  description: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 8,
    lineHeight: 18,
  },
  completedDescription: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
  },
  subtasksProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    maxWidth: 80,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#48bb78',
    borderRadius: 2,
  },
  subtasksText: {
    fontSize: 11,
    color: '#9ca3af',
  },
  subtasksList: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingLeft: 56,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    marginTop: 4,
    paddingTop: 12,
  },
  subtaskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 10,
  },
  subtaskTitle: {
    fontSize: 13,
    color: '#4b5563',
    flex: 1,
  },
  subtaskCompleted: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
  },
  actionsContainer: {
    flexDirection: 'column',
    gap: 6,
  },
  actionButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: '#eef2ff',
  },
  deleteButton: {
    backgroundColor: '#fef2f2',
  },
  priorityIndicator: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
  },
});

export default TodoItem;