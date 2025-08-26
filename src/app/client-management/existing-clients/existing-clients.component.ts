import { Component, OnInit } from '@angular/core';
import { Client } from '../../models/client.model';
import { ExistingClientService } from '../../services/existing-client.service';

@Component({
  selector: 'app-existing-clients',
  templateUrl: './existing-clients.component.html',
  styleUrls: ['./existing-clients.component.css']
})
export class ExistingClientsComponent implements OnInit {
  clients: Client[] = [];
  selectedClientId: number | null = null;
  showDeleteModal = false;
  editMode = false;

  editedClient: Client | null = null;
  editDataForClient: { id: number | undefined } | null = null;

  constructor(private existingClientService: ExistingClientService) { }

  ngOnInit(): void {
    this.fetchClients();
  }

  fetchClients(): void {

    // ✅ Get logged-in userId from localStorage
    const user = localStorage.getItem('user');
    const userId = user ? JSON.parse(user).id : null;

    if (!userId) {
      console.error('❌ User ID not found in localStorage. Please log in again.');
      return;
    }




    this.existingClientService.getAllClients(userId).subscribe({
      next: (data) => {
        this.clients = data;
        this.editDataForClient = null; // ✅ Disable sales edit mode
        this.editMode = false;         // ✅ Disable client edit mode
      },
      error: (err) => console.error('Failed to fetch clients:', err)
    });
  }

  get selectedClient(): Client | undefined {
    return this.clients.find(c => c.id === this.selectedClientId!);
  }

  onClientSelect(): void {
    this.editMode = false;
    if (this.selectedClient) {
      this.editedClient = { ...this.selectedClient };
    }
  }

  enableEdit(): void {
    this.editMode = true;
  }

  saveClient(): void {
    if (!this.selectedClient || !this.editedClient) return;

    this.existingClientService.updateClient(this.selectedClient.id, this.editedClient).subscribe({
      next: () => {
        this.fetchClients(); // ✅ Reloads data and disables edit
      },
      error: (err) => {
        console.error('Error updating client:', err);
        alert('Failed to update client.');
      }
    });
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
  }

  openDeleteModal(): void {
    // ✅ Show confirmation before calling delete
    const confirmDelete = confirm('Are you sure you want to delete this client?');
    if (confirmDelete) {
      this.showDeleteModal = true;

      this.confirmDelete();
      this.fetchClients(); // ✅ Reset edit after reload

    }
  }

  private playWaterDrop(): void {
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
    const bufferSize = context.sampleRate * 1;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = context.createBufferSource();
    noise.buffer = buffer;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, context.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.8);

    noise.connect(gain).connect(context.destination);
    noise.start();
    noise.stop(context.currentTime + 1);
  }

  confirmDelete(): void {
    if (this.selectedClientId != null) {
      this.existingClientService.deleteClient(this.selectedClientId).subscribe({
        next: () => {
          this.selectedClientId = null;
          this.editMode = false;
          this.editedClient = null;
          this.showDeleteModal = false;
          this.fetchClients(); // ✅ Refresh list after delete
          this.playWaterDrop();
          alert('✅ Client deleted successfully.'); // ✅ Success message
        },
        error: (err) => {
          console.error('Failed to delete client:', err);
          alert('❌ Failed to delete client.');
          this.showDeleteModal = false;
        }
      });
    }
  }


  confirmEditSales(data: any): void {
    if (data.saleDateTime && typeof data.saleDateTime === 'string' && !data.saleDateTime.includes('T')) {
      data.saleDateTime += 'T00:00:00';
    }

    this.existingClientService.confirmEditSales(data.id, data).subscribe({
      next: () => {
        this.fetchClients(); // ✅ Reset edit after reload
      },
      error: (err) => console.error('Failed to edit sales:', err)
    });
  }

  confirmDeleteSales(data: any): void {
    // ✅ Step 1: Ask user before deleting
    const confirmDelete = confirm('Are you sure you want to delete this sale?');

    if (!confirmDelete) {
      return; // User cancelled
    }

    // ✅ Step 2: Proceed with deletion if confirmed
    this.existingClientService.confirmDeleteSales(data.id).subscribe({
      next: () => {
        if (this.selectedClientId != null) {
          this.existingClientService.getClientById(this.selectedClientId).subscribe({
            next: (updatedClient) => {
              const index = this.clients.findIndex(c => c.id === this.selectedClientId);
              if (index !== -1) {
                this.clients[index] = updatedClient;
                this.editedClient = { ...updatedClient };
                this.playWaterDrop();
                alert('✅ Sale deleted successfully.'); // ✅ Success message
              }
            },
            error: (err) => {
              console.error('Failed to refresh selected client:', err);
            }
          });
        }
      },
      error: (err) => {
        console.error('Failed to delete sales:', err);
        alert('❌ Failed to delete sale.');
      }
    });
  }


}
