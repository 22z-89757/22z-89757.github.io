---
title: 算法训练day3 -- 链表part01
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day3 -- 链表part01

### 203.移除链表元素

- 力扣题目链接：[203. 移除链表元素 - 力扣（LeetCode）](https://leetcode.cn/problems/remove-linked-list-elements/description/)
- 文档讲解：[203.移除链表元素 | 链表 | 虚拟头节点 | 代码随想录](https://programmercarl.com/0203.%E7%A7%BB%E9%99%A4%E9%93%BE%E8%A1%A8%E5%85%83%E7%B4%A0.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[手把手带你学会操作链表 | LeetCode：203.移除链表元素_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV18B4y1s7R9/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)
- 状态：完成

---

思路：通过虚拟头节点实现简单的指针删除

```csharp
/**
 * Definition for singly-linked list.
 * public class ListNode {
 *     public int val;
 *     public ListNode next;
 *     public ListNode(int val=0, ListNode next=null) {
 *         this.val = val;
 *         this.next = next;
 *     }
 * }
 */
public class Solution {
    public ListNode RemoveElements(ListNode head, int val) {
        //创建虚拟头节点以便方便遍历头节点
        ListNode currentnode = new ListNode(0, head);
        ListNode vhead = currentnode;
        while(currentnode.next != null){
            if (currentnode.next.val == val){
                currentnode.next = currentnode.next.next;
            }
            else{  //如果没删除不要移动指针
                currentnode = currentnode.next;
            }
        }
        return vhead.next;
    }
}
```

### 707.设计链表

- 力扣题目链接：[707. 设计链表 - 力扣（LeetCode）](https://leetcode.cn/problems/design-linked-list/description/)
- 文档讲解：[707.设计链表 | 虚拟头节点 | 双链表 | 代码随想录](https://programmercarl.com/0707.%E8%AE%BE%E8%AE%A1%E9%93%BE%E8%A1%A8.html)
- 视频讲解：[帮你把链表操作学个通透！LeetCode：707.设计链表_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1FU4y1X7WD/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

- 状态：写了好久好久...完成

---

```csharp
//双链表节点( 双向链表头尾插入元素时开销小，都为O(1) )
public class LinkedNode{
    public int val;
    public LinkedNode? last = null;
    public LinkedNode? next = null;
    public LinkedNode(int val = 0)
    {
        this.val = val;
    }
}

public class MyLinkedList {
    //虚拟头节点
    private LinkedNode _vhead;
    //虚拟尾节点
    private LinkedNode _vtail;
    //把链表长度写成外部只读属性
    public int Length {get; private set;}

    //构造函数
    public MyLinkedList() {
        _vhead = new LinkedNode();
        _vtail = new LinkedNode();
        _vhead.next = _vtail;
        _vtail.last = _vhead;
        Length = 0;
    }
    
    public int Get(int index) {
        if (index < 0) return -1;
        LinkedNode currentnode = _vhead;
        while (index-- >= 0){
            currentnode = currentnode.next;
            if (currentnode == _vtail){
                return -1;
            }
        }
        return currentnode.val;
    }
    
    public void AddAtHead(int val) {
        LinkedNode insertnode = new LinkedNode(val);
        insertnode.next = _vhead.next;
        insertnode.last = _vhead;
        _vhead.next.last = insertnode;
        _vhead.next = insertnode;
        Length++;
    }
    
    public void AddAtTail(int val) {
        LinkedNode insertnode = new LinkedNode(val);
        insertnode.last = _vtail.last;
        insertnode.next = _vtail;
        _vtail.last.next = insertnode;
        _vtail.last = insertnode;
        Length++;
    }
    
    public void AddAtIndex(int index, int val) {
        if (index < 0 || index > Length) return;

        LinkedNode cur = new LinkedNode ();
        //从尾节点往前找到插入位置(同时解决了尾插)
        if (index > Length / 2){
            int count = Length - 1 - index;
            cur = _vtail;
            while(count-- >= 0){
                cur = cur.last;
            }
        }
        //从头节点向后找到插入位置
        else{
            cur = _vhead;
            while(index-- >= 0){
                cur = cur.next;
            }
        }
        //在找到的位置插入
        LinkedNode insertnode = new LinkedNode(val);
        insertnode.next = cur;
        insertnode.last = cur.last;
        cur.last.next = insertnode;
        cur.last = insertnode;
        Length++;
    }
    
    public void DeleteAtIndex(int index) {
        if (index < 0 || index >= Length) return;
        //同上
        LinkedNode cur = new LinkedNode ();
        if (index > Length / 2){
            int count = Length - 1 - index;
            cur = _vtail;
            while(count-- >= 0){
                cur = cur.last;
            }
        }
        else{
            cur = _vhead;
            while(index-- >= 0){
                cur = cur.next;
            }
        }
        cur.last.next = cur.next;
        cur.next.last = cur.last;
        
        Length--;
    }
}
```

写了挺久，而且debug了好几次，做一些总结：

- 要注意index越界的问题
- 注意头插尾插的特殊情况
- 如果是双向链表的话，想要完全、正确的插入要赋值四次！
- 可以将写过的方法在其他方法中进行复用（如头插和尾插可复用DeleteAtIndex方法完成）（我的代码没这么做）

### 206.反转链表

- 力扣题目链接：[206. 反转链表 - 力扣（LeetCode）](https://leetcode.cn/problems/reverse-linked-list/description/)
- 文章讲解：[206.反转链表 | 双指针法 | 递归法 | 指针反转 | 代码随想录](https://programmercarl.com/0206.%E7%BF%BB%E8%BD%AC%E9%93%BE%E8%A1%A8.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[帮你拿下反转链表 | LeetCode：206.反转链表 | 双指针法 | 递归法_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1nB4y1i7eL/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)
- 状态：完成

---

#### 双指针法

```csharp
public class Solution {
    public ListNode ReverseList(ListNode head) {
        ListNode? pre = null;
        ListNode? cur = head;
        while(cur != null){
            //记录cur后一个节点地址
            ListNode? temp = cur.next;
            //反转cur节点的指向
            cur.next = pre;
            //移动到下一目标位置
            pre = cur;
            cur = temp;
        }
        return pre;
    }
}
```

如图：

![image](/assets/算法训练/image-20260403193725-3ijvas3.png)

![image](/assets/算法训练/image-20260403193742-b11gml5.png)

![image](/assets/算法训练/image-20260403193840-92yd8ix.png)

ps: 用temp记录cur后一个节点

#### 递归法

`//TODO`
