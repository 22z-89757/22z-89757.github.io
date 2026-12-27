---
title: 算法训练day4 -- 链表part02
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day4 -- 链表part02

### 24.两两交换链表中的节点

- 力扣题目链接：[24. 两两交换链表中的节点 - 力扣（LeetCode）](https://leetcode.cn/problems/swap-nodes-in-pairs/)
- 文章讲解：[24. 两两交换链表中的节点 | 链表 | 虚拟头结点 | 节点交换 | 代码随想录](https://programmercarl.com/0024.%E4%B8%A4%E4%B8%A4%E4%BA%A4%E6%8D%A2%E9%93%BE%E8%A1%A8%E4%B8%AD%E7%9A%84%E8%8A%82%E7%82%B9.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[帮你把链表细节学清楚！ | LeetCode：24. 两两交换链表中的节点_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1YT411g7br/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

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
    public ListNode SwapPairs(ListNode head) {
        ListNode vhead = new ListNode();
        vhead.next = head;
        ListNode cur = vhead;
        while(cur.next != null && cur.next.next != null){   //不能交换两个条件的顺序！
            //交换
            ListNode tmp = cur.next;
            cur.next = cur.next.next;
            tmp.next = cur.next.next;
            cur.next.next = tmp;
            //移动cur
            cur = tmp; //cur = cur.next.next;
        }
        return vhead.next;
    }
}
```

时间复杂度O(n)，空间复杂度O(1)

交换过程如图：

![1883C1EDC0511D590E1A57BD990FB73F](/assets/算法训练/1883C1EDC0511D590E1A57BD990FB73F-20260405122403-9mppp67.jpg)

注意：操作的指针一定要在交换的两个节点的前一个节点

ps: 做这样的题一定自己画一下图理解，干想太难了，画图就很简单了    <(°O°)>

### 19.删除链表的倒数第N个节点

- 力扣题目链接：[19. 删除链表的倒数第 N 个结点 - 力扣（LeetCode）](https://leetcode.cn/problems/remove-nth-node-from-end-of-list/description/)

- 文章讲解：[19.删除链表的倒数第N个节点 | 双指针 | 虚拟头节点 | 代码随想录](https://programmercarl.com/0019.%E5%88%A0%E9%99%A4%E9%93%BE%E8%A1%A8%E7%9A%84%E5%80%92%E6%95%B0%E7%AC%ACN%E4%B8%AA%E8%8A%82%E7%82%B9.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[链表遍历学清楚！ | LeetCode：19.删除链表倒数第N个节点_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1vW4y1U7Gf/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

注意到题目规定的是单链表

使用双指针思想完成，让快指针比慢指针快n+1个节点，当快指针移动到节点最后的null的时候慢指针的后一个节点是目标节点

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
    public ListNode RemoveNthFromEnd(ListNode head, int n) {
        ListNode vhead = new ListNode();
        vhead.next = head;
        ListNode lowNode = vhead;
        ListNode fastNode = vhead;

        //找到需要删除的节点位置
        while(n >= 0){
            fastNode = fastNode.next;
            n--;
        }//达成fastindex在lowindex之后n + 1个位置
        while(fastNode != null){
            fastNode = fastNode.next;
            lowNode = lowNode.next;
        }//lowNode节点的后一个节点即需要删除节点

        ListNode tmp = lowNode.next;
        //删除操作
        lowNode.next = lowNode.next.next;
        //让gc释放删除的节点
        tmp.next = null;
        return vhead.next; //这里不要return head，因为head可能是被删除的节点;
    }
}
```

时间复杂度O(n)，空间复杂度O(1)        <(°O°)>

### 面试题 02.07. 链表相交

- 力扣题目链接：[面试题 02.07. 链表相交](https://leetcode.cn/problems/intersection-of-two-linked-lists-lcci/)
- 文章讲解：[双指针技巧：链表相交问题（力扣 160 链表相交） | 代码随想录](https://programmercarl.com/%E9%9D%A2%E8%AF%95%E9%A2%9802.07.%E9%93%BE%E8%A1%A8%E7%9B%B8%E4%BA%A4.html)

---

思路：先让两个链表的剩余部分一样长，然后同时移动做判断

```csharp
/**
 * Definition for singly-linked list.
 * public class ListNode {
 *     public int val;
 *     public ListNode next;
 *     public ListNode(int x) { val = x; }
 * }
 */
public class Solution {
    public ListNode GetIntersectionNode(ListNode headA, ListNode headB) {
        ListNode copyA = headA;
        ListNode copyB = headB;
        int countA = 0;
        int countB = 0;

		//判断两个链表各自的长短
        while (copyA != null){
            copyA = copyA.next;
            countA++;
        }
        while (copyB != null){
            copyB = copyB.next;
            countB++;
        }
        int offset = Math.Abs(countB - countA);

		//判断是哪个长，移动对应头节点
        if (countB > countA){
            while(offset > 0){
                headB = headB.next;
                offset--;
            }    
        }
        else{
            while(offset > 0){
                headA = headA.next;
                offset--;
            }
        }
        
		//遍历找交叉节点
        while (headA != headB){
            headA = headA.next;
            headB = headB.next;
			if (headA == null || headB == null){
				return null;   //如果没有交叉
			}
        }
        return headA;
    }
}
```

时间复杂度O(n)，空间复杂度O(1)

附加：因为题目中说val的值是大于1的，所以可以遍历AB中任意一条链表将其中的数据改为负数，再让从另一条链表遍历，碰到的第一个值为负数的链表即为交叉起点

 \<(°O°)\>\<(°O°)\>\<(°O°)\>

### 142.环形链表 II

- 力扣题目链接：[142. 环形链表 II](https://leetcode.cn/problems/linked-list-cycle-ii/)
- 文章讲解：[142.环形链表II | 快慢指针 | 环入口查找 | 代码随想录](https://programmercarl.com/0142.%E7%8E%AF%E5%BD%A2%E9%93%BE%E8%A1%A8II.html)
- 视频讲解：[把环形链表讲清楚！ 如何判断环形链表？如何找到环形链表的入口？ LeetCode：142.环形链表II_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1if4y1d7ob/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

思路：首先想到把每个节点都存下来，遍历直到有相同节点出现返回该节点，但空间复杂度为O(n)

时间复杂度为O(n)，空间复杂度为O(1)的写法：（分析过程复杂，可以看看文章讲解）

```csharp
public class Solution
{
    public ListNode DetectCycle(ListNode head)
    {
        ListNode fast = head;
        ListNode slow = head;
        while (fast != null && fast.next != null)
        {
            slow = slow.next;
            fast = fast.next.next;
            if (fast == slow) //这个条件说明有环
            {
                fast = head;
                while (fast != slow) //让两个指针分别从相遇位置和链表头节点开始走，都每次走一个节点，两个指针相遇位置即循环起点
                {
                    fast = fast.next;
                    slow = slow.next;
                }
                return fast;
            }
        }
        return null;
    }
}
```

‍

### 链表篇总结：[链表总结篇 | 虚拟头结点 | 双指针法 | 反转链表 | 代码随想录](https://www.programmercarl.com/%E9%93%BE%E8%A1%A8%E6%80%BB%E7%BB%93%E7%AF%87.html)
