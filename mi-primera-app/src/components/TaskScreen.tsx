import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Platform,
  Modal,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { LinearGradient } from 'expo-linear-gradient';
import { getData, saveData, removeData } from '../../utils/storage';
import { User } from '../../App';

type Task = {
  id: number;
  text: string;
  completed: boolean;
  date?: string;       // dd/mm/yyyy
  time?: string;       // hh:mm AM/PM
  timestamp?: number;  // epoch ms of chosen date+time
};

type TaskScreenProps = {
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
};

export default function TaskScreen({ setUser }: TaskScreenProps) {
  const [task, setTask] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Estados para la entrada manual de fecha y hora
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');

  // Estados para el modal de edición
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [currentEditingTask, setCurrentEditingTask] = useState<Task | null>(null);
  const [editedText, setEditedText] = useState('');
  const [editedDateInput, setEditedDateInput] = useState('');
  const [editedTimeInput, setEditedTimeInput] = useState('');


  useEffect(() => {
    const loadData = async () => {
      const user = await getData<User>('currentUser');
      if (user) {
        const allTasks = (await getData<{ [email: string]: Task[] }>('tasks')) || {};
        setCurrentUser(user);
        setTasks(allTasks[user.email] || []);
      }
      // Inicializar los inputs de fecha y hora con la fecha actual
      const now = new Date();
      setDateInput(formatDate(now));
      setTimeInput(formatTime(now));
    };
    loadData();
  }, []);

  const addTask = async () => {
    if (!task || !currentUser) return;
    if (!dateInput || !timeInput) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Por favor, ingresa la fecha y hora.' });
      return;
    }

    // Parsear la fecha y hora de los inputs
    const [day, month, year] = dateInput.split('/').map(Number);
    const [time, ampm] = timeInput.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;

    const selectedDateTime = new Date(year, month - 1, day, hours, minutes);

    // No permitir programar en el pasado
    if (selectedDateTime.getTime() < Date.now()) {
      alert('La fecha/hora seleccionada debe ser futura.');
      return;
    }

    const allTasks = (await getData<{ [email: string]: Task[] }>('tasks')) || {};
    const userTasks = allTasks[currentUser.email] || [];
    const newTask: Task = {
      id: Date.now(),
      text: task,
      completed: false,
      date: dateInput,
      time: timeInput,
      timestamp: selectedDateTime.getTime(),
    };

    const updatedTasks = [...userTasks, newTask];
    allTasks[currentUser.email] = updatedTasks;
    await saveData('tasks', allTasks);
    setTasks(updatedTasks);
    setTask('');
  };

  const toggleComplete = async (taskId: number) => {
    if (!currentUser) return;
    const updatedTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    setTasks(updatedTasks);
    const allTasks = (await getData<{ [email: string]: Task[] }>('tasks')) || {};
    allTasks[currentUser.email] = updatedTasks;
    await saveData('tasks', allTasks);
  };

  const deleteTask = async (taskId: number) => {
    if (!currentUser) return;
    const updatedTasks = tasks.filter((t) => t.id !== taskId);
    setTasks(updatedTasks);
    const allTasks = (await getData<{ [email:string]: Task[]}>('tasks')) || {};
    allTasks[currentUser.email] = updatedTasks;
    await saveData('tasks', allTasks);
  };

  const handleEditPress = (taskToEdit: Task) => {
    setCurrentEditingTask(taskToEdit);
    setEditedText(taskToEdit.text);
    setEditedDateInput(taskToEdit.date || '');
    setEditedTimeInput(taskToEdit.time || '');
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!currentUser || !currentEditingTask) return;

    const [day, month, year] = editedDateInput.split('/').map(Number);
    const [time, ampm] = editedTimeInput.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    const editedTimestamp = new Date(year, month - 1, day, hours, minutes).getTime();

    const updatedTasks = tasks.map((t) =>
      t.id === currentEditingTask.id
        ? {
            ...t,
            text: editedText,
            date: editedDateInput,
            time: editedTimeInput,
            timestamp: editedTimestamp,
          }
        : t
    );
    setTasks(updatedTasks);

    const allTasks = (await getData<{ [email: string]: Task[] }>('tasks')) || {};
    allTasks[currentUser.email] = updatedTasks;
    await saveData('tasks', allTasks);

    setEditModalVisible(false);
    setCurrentEditingTask(null);
    setEditedText('');
    setEditedDateInput('');
    setEditedTimeInput('');
  };

  const logout = async () => {
    await removeData('currentUser');
    setUser(null);
  };

  // Formateo: dd/mm/yyyy
  const formatDate = (d: Date) => {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Formateo: hh:mm AM/PM
  const formatTime = (d: Date) => {
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    if (hours === 0) hours = 12;
    return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  };

  return (
    <LinearGradient colors={['#fce7f3', '#f5d0fe', '#ede9fe']} style={styles.gradientContainer}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Panel de Control</Text>
          <TouchableOpacity onPress={logout}>
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.mainContent}>
          <View style={styles.taskBoxContainer}>

            {/* FORM (tarjeta) */}
            <LinearGradient colors={['#fbcfe8', '#e9d5ff']} style={styles.formContainer}>
              <Text style={styles.formTitle}>Registrar Nueva Tarea</Text>

              <TextInput
                placeholder="Título de la tarea"
                placeholderTextColor="#9b6fd9"
                value={task}
                onChangeText={setTask}
                style={styles.input}
              />

              <TextInput
                placeholder="Fecha (dd/mm/aaaa)"
                placeholderTextColor="#9b6fd9"
                value={dateInput}
                onChangeText={setDateInput}
                style={styles.input}
                keyboardType="numeric"
              />

              <TextInput
                placeholder="Hora (hh:mm AM/PM)"
                placeholderTextColor="#9b6fd9"
                value={timeInput}
                onChangeText={setTimeInput}
                style={styles.input}
              />

              <TouchableOpacity style={styles.buttonPrimary} onPress={addTask}>
                <Text style={styles.buttonText}>Guardar Tarea</Text>
              </TouchableOpacity>
            </LinearGradient>

            {/* LISTA */}
            <LinearGradient colors={['#f5d0fe', '#e9d5ff']} style={styles.taskListContainer}>
              <Text style={styles.listTitle}>Lista de Tareas</Text>
              <FlatList
                data={tasks.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity activeOpacity={0.7} onPress={() => toggleComplete(item.id)}>
                    <View style={styles.taskItem}>
                      <View style={styles.taskContent}>
                        <Text style={item.completed ? styles.taskItemTextCompleted : styles.taskItemText}>
                          {item.text}
                        </Text>
                        {item.date && <Text style={styles.taskDate}>📅 {item.date}</Text>}
                        {item.time && <Text style={styles.taskDate}>⏰ {item.time}</Text>}
                      </View>
                      <View style={styles.taskActions}>
                        <TouchableOpacity onPress={() => handleEditPress(item)}>
                          <Text style={styles.actionIcon}>✏️</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => deleteTask(item.id)}>
                          <Text style={styles.actionIcon}>🗑️</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>¡No tienes tareas programadas aún! 🌸</Text>}
              />
            </LinearGradient>

          </View>
        </ScrollView>
      </SafeAreaView>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isEditModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.formTitle}>Editar Tarea</Text>
            <TextInput
              placeholder="Título de la tarea"
              placeholderTextColor="#9b6fd9"
              value={editedText}
              onChangeText={setEditedText}
              style={styles.input}
            />
            <TextInput
              placeholder="Fecha (dd/mm/aaaa)"
              placeholderTextColor="#9b6fd9"
              value={editedDateInput}
              onChangeText={setEditedDateInput}
              style={styles.input}
              keyboardType="numeric"
            />
            <TextInput
              placeholder="Hora (hh:mm AM/PM)"
              placeholderTextColor="#9b6fd9"
              value={editedTimeInput}
              onChangeText={setEditedTimeInput}
              style={styles.input}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.buttonPrimary, styles.buttonCancel]} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.buttonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.buttonPrimary} onPress={handleSaveEdit}>
                <Text style={styles.buttonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientContainer: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    backgroundColor: '#fff',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderColor: '#f3e8ff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 3,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#6d28d9' },
  logoutText: { color: '#9333ea', fontWeight: '600' },
  mainContent: { padding: 20, flexGrow: 1 },
  taskBoxContainer: { flexDirection: 'column', gap: 15 },

  formContainer: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#7e22ce',
    marginBottom: 12,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    borderColor: '#d8b4fe',
    borderWidth: 1,
    color: '#6b21a8',
    marginBottom: 12,
  },

  /* pseudo inputs (date/time) */
  pseudoInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#d8b4fe',
    marginBottom: 12,
  },
  pseudoInputText: {
    color: '#6b21a8',
    fontSize: 16,
  },
  placeholderText: {
    color: '#b794f4',
    fontSize: 16,
  },
  pseudoInputIcon: {
    fontSize: 18,
  },

  buttonPrimary: {
    backgroundColor: '#a855f7',
    borderRadius: 10,
    paddingVertical: 12,
    shadowColor: '#7e22ce',
    shadowOpacity: 0.28,
    shadowRadius: 8,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center' },

  taskListContainer: {
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#7e22ce',
    marginBottom: 10,
    textAlign: 'center',
  },
  taskItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 5,
    borderLeftColor: '#c084fc',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskContent: {
    flex: 1,
  },
  taskItemText: { color: '#4b0082', fontSize: 16, fontWeight: '600' },
  taskItemTextCompleted: {
    color: '#a78bfa',
    fontSize: 16,
    fontWeight: '600',
    textDecorationLine: 'line-through',
  },
  taskDate: { color: '#9333ea', fontSize: 14, marginTop: 6 },
  taskActions: {
    flexDirection: 'row',
    gap: 15,
  },
  actionIcon: {
    fontSize: 20,
  },
  emptyText: { textAlign: 'center', color: '#6b21a8', marginTop: 20 },

  // Estilos del Modal
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    backgroundColor: '#f3e8ff',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 10,
    gap: 10,
  },
  buttonCancel: {
    backgroundColor: '#d8b4fe',
  },
});
